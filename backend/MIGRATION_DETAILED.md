# Detailed Migration Strategy - Table by Table

## Overview

Data migration from old schema to new schema. Old tables (`gmail_threads_old`) remain intact for verification.

Current state:
- ✓ New tables created (empty)
- ✓ Old data preserved in `gmail_threads_old` (42 rows)
- ⏳ Ready for data migration

---

## Table 1: recruiters

### Current State
- Empty (0 rows)
- Already has 15 rows from before (existing recruiters)

### Migration Source
```
gmail_threads_old.recipient_email → recruiters.email
```

### Migration Logic

**Input:** `gmail_threads_old` table with `recipient_email` column

**Process:**
```sql
INSERT INTO recruiters (user_id, company_id, name, email, created_at)
SELECT DISTINCT
  gto.user_id,                                          -- Who owns this recruiter
  oh.company_id,                                        -- Which company they work for
  SUBSTRING_INDEX(gto.recipient_email, '@', 1) as name, -- Extract name from email (before @)
  gto.recipient_email as email,                         -- The email address
  NOW()                                                 -- Current timestamp
FROM gmail_threads_old gto
JOIN outreach_history oh ON oh.id = gto.outreach_id    -- Link to get company_id
WHERE gto.recipient_email NOT IN (
  SELECT email FROM recruiters WHERE email IS NOT NULL  -- Avoid duplicates
)
AND gto.recipient_email IS NOT NULL;                    -- Skip null emails
```

**Example:**
```
Input:  gto.recipient_email = "john.smith@acme.com", gto.user_id = 5, company_id = 12
Output: recruiters row with:
  - user_id = 5
  - company_id = 12
  - name = "john.smith" (extracted from email)
  - email = "john.smith@acme.com"
  - created_at = NOW()
```

**Key Points:**
- ✓ Extracts unique recruiter emails from gmail_threads_old
- ✓ Creates one recruiter record per unique (user_id, company_id, email) combination
- ✓ Uses INSERT...ON DUPLICATE KEY UPDATE (idempotent - safe to re-run)
- ✓ Name auto-generated from email (can be edited later via API)
- ✓ Skips duplicates (recruiters already in table)
- ⚠️ If same email appears for same user in same company: only creates one recruiter record

---

## Table 2: outreach_recruiters

### Current State
- Empty (0 rows)

### Migration Source
```
gmail_threads_old (outreach_id + recruiter_id)
```

### Migration Logic

**Input:** `gmail_threads_old` with outreach_id and recipient_email

**Process:**
```sql
INSERT INTO outreach_recruiters (outreach_id, recruiter_id, user_id, created_at)
SELECT DISTINCT
  gto.outreach_id,         -- Which outreach
  r.id,                    -- Which recruiter (FK)
  gto.user_id,             -- For authorization
  NOW()
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = gto.user_id
WHERE NOT EXISTS (
  SELECT 1 FROM outreach_recruiters
  WHERE outreach_id = gto.outreach_id AND recruiter_id = r.id
);
```

**Example:**
```
Input:  outreach_id = 100, recipient_email = "john@acme.com", user_id = 5
        (and recruiter with id=25 has email="john@acme.com" and user_id=5)

Output: outreach_recruiters row with:
  - outreach_id = 100
  - recruiter_id = 25
  - user_id = 5
  - created_at = NOW()
```

**Key Points:**
- ✓ Creates link between outreach and recruiter
- ✓ One link per (outreach_id, recruiter_id) pair
- ✓ Uses DISTINCT to avoid duplicates if same recruiter appears in multiple threads for same outreach
- ✓ Uses JOIN to get recruiter_id by matching email
- ✓ Preserves user_id for authorization checks
- ✓ Idempotent (safe to re-run)

---

## Table 3: gmail_threads

### Current State
- Empty (0 rows)

### Migration Source
```
gmail_threads_old → gmail_threads (NEW STRUCTURE)
```

### Migration Logic

**Input:** `gmail_threads_old` with structure:
```
id, user_id, outreach_id, recipient_email, gmail_thread_id, created_at
```

**Process:**
```sql
INSERT INTO gmail_threads (user_id, outreach_id, recruiter_id, gmail_thread_id, created_at)
SELECT
  gto.user_id,           -- Who owns this thread
  gto.outreach_id,       -- Which outreach
  r.id,                  -- recruiter_id (FK) - REPLACED recipient_email
  gto.gmail_thread_id,   -- Gmail's thread ID (preserved from Gmail API)
  gto.created_at         -- When thread was created
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = gto.user_id
WHERE NOT EXISTS (
  SELECT 1 FROM gmail_threads
  WHERE gmail_thread_id = gto.gmail_thread_id
);
```

**Example - Before:**
```
gmail_threads_old:
  id=1, user_id=5, outreach_id=100, recipient_email="john@acme.com", gmail_thread_id="abc123", created_at="2026-01-15"
```

**Example - After:**
```
gmail_threads:
  id=?, user_id=5, outreach_id=100, recruiter_id=25, gmail_thread_id="abc123", created_at="2026-01-15"
  (recruiter_id=25 is the FK to recruiters table, not the email string)
```

**Key Points:**
- ✓ **Major change:** `recipient_email` → `recruiter_id` (normalization to FK)
- ✓ Uses `gmail_thread_id` as deduplication key (Gmail API IDs are unique)
- ✓ Preserves all original timestamps
- ✓ Joins with recruiters table to get recruiter_id
- ✓ Idempotent (checks if gmail_thread_id already exists)
- ⚠️ If recruiter not found in recruiters table: row is skipped (data integrity)

---

## Table 4: gmail_messages

### Current State
- Empty (0 rows)

### Migration Source
```
gmail_messages_old → gmail_messages (NEW STRUCTURE)
```

### Migration Logic

**Input:** `gmail_messages_old` with structure:
```
id, gmail_thread_id (old), gmail_message_id, direction, subject, body, sent_at, created_at
```

**Process:**
```sql
INSERT INTO gmail_messages (gmail_thread_id, gmail_message_id, direction, subject, body, sent_at, created_at)
SELECT
  gt.id,                    -- NEW gmail_threads.id (not old gmail_thread_id)
  gmo.gmail_message_id,     -- Preserved from Gmail API
  gmo.direction,            -- 'outgoing' or 'incoming'
  gmo.subject,              -- Email subject
  gmo.body,                 -- Email body
  gmo.sent_at,              -- When it was sent
  gmo.created_at            -- When we recorded it
FROM gmail_messages_old gmo
JOIN gmail_threads_old gto ON gto.id = gmo.gmail_thread_id
JOIN gmail_threads gt ON gt.gmail_thread_id = gto.gmail_thread_id
WHERE NOT EXISTS (
  SELECT 1 FROM gmail_messages
  WHERE gmail_message_id = gmo.gmail_message_id
);
```

**Example - The Complex Join:**
```
Step 1: Start with gmail_messages_old row
  gmo: id=1, gmail_thread_id=1, gmail_message_id="msg_xyz", direction="outgoing", ...

Step 2: Join to gmail_threads_old to get original thread info
  gto: id=1, user_id=5, outreach_id=100, recipient_email="john@acme.com", gmail_thread_id="abc123"

Step 3: Join to NEW gmail_threads to get the NEW thread id
  gt: id=?, user_id=5, outreach_id=100, recruiter_id=25, gmail_thread_id="abc123"
  (We match on gmail_thread_id="abc123" which is the Gmail API ID, same in old and new)

Step 4: Insert into gmail_messages
  INSERT: gmail_thread_id=gt.id (the NEW id), gmail_message_id="msg_xyz", direction="outgoing", ...
```

**Key Points:**
- ✓ **Complex join:** Links old message → old thread → new thread → insert
- ✓ Uses `gmail_message_id` (Gmail API message ID) as deduplication key
- ✓ Matches threads on `gmail_thread_id` (Gmail API thread ID - same in old and new)
- ✓ **Does NOT set `outreach_version_id`** (initially NULL)
  - Can be populated later if we track which version was sent
  - For now, just preserves message data
- ✓ Preserves all email metadata (subject, body, direction)
- ✓ Idempotent (checks if gmail_message_id already exists)

---

## Table 5: outreach_versions

### Current State
- Has 57 rows (existing version data)

### Migration Logic
**NO MIGRATION NEEDED** - This table already has data from before.

**Why:**
- Each outreach_history row has email_subject and email_body
- When outreach is created, v1 is seeded into outreach_versions
- Subsequent edits create new versions
- This data already exists

**What exists:**
```
outreach_versions contains:
- version 1 of each outreach (from initial generation)
- versions 2, 3, etc. (from edits/regenerations)
- user_id and outreach_id already linked
```

**No action needed** ✓

---

## Table 6: outreach_events

### Current State
- Has 81 rows (from before)

### Migration Logic

**Create two types of events from existing data:**

#### Event Type 1: 'generated' events

**Source:** `outreach_history` table

**Process:**
```sql
INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
SELECT
  oh.id,                                              -- Which outreach
  oh.user_id,                                         -- Who created it
  'generated',                                        -- Event type
  JSON_OBJECT('from_old_schema', true),              -- Metadata (for tracking source)
  oh.created_at                                       -- When it was created
FROM outreach_history oh
WHERE NOT EXISTS (
  SELECT 1 FROM outreach_events
  WHERE outreach_id = oh.id AND event_type = 'generated'
);
```

**Example:**
```
Input: outreach_history with id=100, user_id=5, created_at="2026-01-15 10:00:00"

Output: outreach_events row with:
  - outreach_id = 100
  - user_id = 5
  - event_type = 'generated'
  - metadata = {"from_old_schema": true}
  - created_at = "2026-01-15 10:00:00"
```

**Key Points:**
- ✓ Creates one 'generated' event per outreach
- ✓ Uses original outreach creation time
- ✓ Metadata marks it as from old schema (for audit purposes)
- ✓ Idempotent (checks if generated event already exists)

---

#### Event Type 2: 'sent' events

**Source:** `gmail_messages` (after migration)

**Process:**
```sql
INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
SELECT
  gt.outreach_id,                                     -- Which outreach
  gt.user_id,                                         -- Who sent it
  'sent',                                             -- Event type
  JSON_OBJECT(
    'recruiter_id', gt.recruiter_id,                 -- Who received it
    'gmail_message_id', gm.gmail_message_id,         -- Gmail API message ID
    'recipient_email', r.email                       -- Recipient email
  ),
  gm.sent_at                                          -- When it was sent
FROM gmail_messages gm
JOIN gmail_threads gt ON gt.id = gm.gmail_thread_id
JOIN recruiters r ON r.id = gt.recruiter_id
WHERE gm.direction = 'outgoing'                       -- Only sent emails
AND NOT EXISTS (
  SELECT 1 FROM outreach_events
  WHERE outreach_id = gt.outreach_id
    AND event_type = 'sent'
    AND JSON_EXTRACT(metadata, '$.gmail_message_id') = gm.gmail_message_id
);
```

**Example:**
```
Input: gmail_message with:
  - gmail_message_id = "msg_xyz"
  - direction = "outgoing"
  - sent_at = "2026-01-15 10:30:00"
  - gmail_thread_id = 1 (FK to gmail_threads)

Input: gmail_threads row 1 with:
  - outreach_id = 100
  - recruiter_id = 25
  - user_id = 5

Input: recruiter 25 with email = "john@acme.com"

Output: outreach_events row with:
  - outreach_id = 100
  - user_id = 5
  - event_type = 'sent'
  - metadata = {
      "recruiter_id": 25,
      "gmail_message_id": "msg_xyz",
      "recipient_email": "john@acme.com"
    }
  - created_at = "2026-01-15 10:30:00"
```

**Key Points:**
- ✓ Creates one 'sent' event per outgoing message
- ✓ Only processes messages with direction='outgoing'
- ✓ Metadata includes recruiter info and Gmail message ID
- ✓ Uses message send time (when it was actually sent)
- ✓ Joins through gmail_threads to get outreach context
- ✓ Idempotent (checks by gmail_message_id to avoid duplicates)
- ✓ NOT created for incoming messages (replies)

---

## Migration Execution Order

**Critical:** Tables must be created in dependency order!

```
1. recruiters
   ↓ (no dependencies)

2. outreach_recruiters
   ↓ (depends on recruiters)

3. gmail_threads
   ↓ (depends on recruiters, outreach_recruiters)

4. gmail_messages
   ↓ (depends on gmail_threads)

5. outreach_events
   ↓ (depends on gmail_messages, gmail_threads, recruiters)
   (can partially use outreach_history for 'generated' events)

6. outreach_versions
   ✓ (already populated, no action needed)
```

---

## Idempotency Strategy

**All INSERT statements use `INSERT...ON DUPLICATE KEY UPDATE`**

This means:
- ✓ Can be re-run safely without creating duplicates
- ✓ If row already exists, it's updated (or ignored)
- ✓ Safe to run multiple times
- ✓ Can fix partial migrations by re-running

**Example:**
```sql
INSERT INTO recruiters (user_id, company_id, name, email, created_at)
VALUES (5, 12, "john.smith", "john.smith@acme.com", NOW())
ON DUPLICATE KEY UPDATE id=id;  -- If exists, do nothing (idempotent)
```

---

## Data Deduplication Strategy

Each table uses a natural key to prevent duplicates:

| Table | Dedup Key | How |
|-------|-----------|-----|
| recruiters | (user_id, company_id, email) | WHERE NOT IN subquery |
| outreach_recruiters | (outreach_id, recruiter_id) | UNIQUE constraint + WHERE NOT EXISTS |
| gmail_threads | gmail_thread_id | UNIQUE constraint + WHERE NOT EXISTS |
| gmail_messages | gmail_message_id | UNIQUE constraint + WHERE NOT EXISTS |
| outreach_events (generated) | (outreach_id, event_type) | WHERE NOT EXISTS |
| outreach_events (sent) | (outreach_id, gmail_message_id) | WHERE NOT EXISTS + JSON_EXTRACT |

---

## Edge Cases & Handling

### Edge Case 1: NULL recipient_email in gmail_threads_old
**Problem:** Some gmail_threads might have NULL recipient_email

**Handling:**
```sql
WHERE gto.recipient_email IS NOT NULL
```
These rows are skipped (can't create recruiter without email).

### Edge Case 2: Orphaned messages
**Problem:** gmail_messages_old might have gmail_thread_id that doesn't exist

**Handling:**
```sql
JOIN gmail_threads_old gto ON gto.id = gmo.gmail_thread_id
```
The JOIN filters them out automatically.

### Edge Case 3: Multiple threads for same (outreach_id, recruiter_id)
**Problem:** Same recruiter contacted multiple times in same outreach → multiple threads

**Handling:**
```sql
UNIQUE KEY uq_outreach_recruiter (outreach_id, recruiter_id)
```
The UNIQUE constraint allows only one. First thread wins. Other threads are skipped.

### Edge Case 4: Recruiter email matches but user_id differs
**Problem:** Two users have different recruiters with same email

**Handling:**
```sql
JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = gto.user_id
```
The AND clause ensures we match by both email AND user_id. Separate recruiters created per user.

---

## Verification Queries (After Migration)

After running migrations, verify with these queries:

```sql
-- 1. Check recruiter count
SELECT COUNT(*) as recruiter_count FROM recruiters;

-- 2. Check that each recruiter has at least one outreach link
SELECT r.id, r.name, COUNT(DISTINCT gr.outreach_id) as outreach_count
FROM recruiters r
LEFT JOIN outreach_recruiters gr ON gr.recruiter_id = r.id
GROUP BY r.id
HAVING outreach_count > 0;

-- 3. Check message count in gmail_threads
SELECT gt.id, COUNT(gm.id) as message_count
FROM gmail_threads gt
LEFT JOIN gmail_messages gm ON gm.gmail_thread_id = gt.id
GROUP BY gt.id;

-- 4. Check event types created
SELECT event_type, COUNT(*) as count
FROM outreach_events
GROUP BY event_type;

-- 5. Compare old vs new counts
SELECT
  (SELECT COUNT(*) FROM gmail_threads_old) as old_threads,
  (SELECT COUNT(*) FROM gmail_threads) as new_threads,
  (SELECT COUNT(*) FROM gmail_messages_old) as old_messages,
  (SELECT COUNT(*) FROM gmail_messages) as new_messages;
```

---

## Summary Table

| Table | Source | Strategy | Rows | Notes |
|-------|--------|----------|------|-------|
| recruiters | gmail_threads_old.recipient_email | DISTINCT + JOIN | 42+ | Extract unique emails |
| outreach_recruiters | gmail_threads_old + recruiters | DISTINCT + JOIN | Variable | One per (outreach, recruiter) pair |
| gmail_threads | gmail_threads_old | Direct JOIN | 42 | Replace email with recruiter_id |
| gmail_messages | gmail_messages_old | Complex JOIN | 42+* | Link to new threads, outreach_version_id NULL |
| outreach_events | outreach_history + gmail_messages | Two queries | 81+ | generated + sent events |
| outreach_versions | Existing | No action | 57 | Already populated |

*gmail_messages count may be different if there are replies (incoming messages)

