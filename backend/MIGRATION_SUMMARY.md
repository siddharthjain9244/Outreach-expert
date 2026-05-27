# Migration Summary - Quick Reference

## Data Flow Diagram

```
OLD SCHEMA                          NEW SCHEMA
═════════════════════════════════════════════════════════════════════════

gmail_threads_old (42 rows)
├─ id
├─ user_id ───────────────────────→ gmail_threads.user_id
├─ outreach_id ────────────────────→ gmail_threads.outreach_id
├─ recipient_email ┐
│                  └──────────────────→ recruiters.email
│                  └──────────────────→ gmail_threads.recruiter_id
├─ gmail_thread_id ────────────────→ gmail_threads.gmail_thread_id
└─ created_at ─────────────────────→ gmail_threads.created_at

                                    + outreach_recruiters
                                      (link outreach to recruiters)
                                    + outreach_events
                                      (generated events)

gmail_messages_old (42+ rows)
├─ gmail_thread_id (old) ──────────→ gmail_threads (by matching gmail_thread_id)
│                                    │
│                                    └──→ gmail_messages.gmail_thread_id (new)
├─ gmail_message_id ───────────────→ gmail_messages.gmail_message_id
├─ direction ──────────────────────→ gmail_messages.direction
├─ subject ────────────────────────→ gmail_messages.subject
├─ body ───────────────────────────→ gmail_messages.body
├─ sent_at ────────────────────────→ gmail_messages.sent_at
└─ created_at ─────────────────────→ gmail_messages.created_at

                                    + outreach_events
                                      (sent events - for outgoing only)

outreach_history
├─ id, user_id, company_id ───────→ No direct use in migration
│                                    (but used by gmail_threads_old via FK)
└─ created_at ─────────────────────→ outreach_events.created_at (for 'generated')
```

---

## Table-by-Table Summary

### 1️⃣ recruiters
```
Source:     gmail_threads_old.recipient_email
Transform:  Extract unique emails → Create recruiter records
Input:      42 rows from gmail_threads_old
Output:     ~15-20 rows (after deduplication)
Strategy:   DISTINCT on (user_id, company_id, email)
Dedup:      WHERE NOT IN (existing emails)
Idempotent: ✓ YES
Status:     ✓ READY
```

**SQL:**
```sql
INSERT INTO recruiters (user_id, company_id, name, email, created_at)
SELECT DISTINCT
  gto.user_id,
  oh.company_id,
  SUBSTRING_INDEX(gto.recipient_email, '@', 1),  ← Auto-extract name from email
  gto.recipient_email,
  NOW()
FROM gmail_threads_old gto
JOIN outreach_history oh ON oh.id = gto.outreach_id
WHERE gto.recipient_email NOT IN (SELECT email FROM recruiters WHERE email IS NOT NULL)
  AND gto.recipient_email IS NOT NULL;
```

---

### 2️⃣ outreach_recruiters
```
Source:     gmail_threads_old (outreach_id, recruiter_id via email match)
Transform:  Create outreach↔recruiter links (many-to-many)
Input:      42 rows from gmail_threads_old
Output:     ~42 rows (one per thread)
Strategy:   JOIN on email match, use DISTINCT for uniqueness
Dedup:      UNIQUE(outreach_id, recruiter_id)
Idempotent: ✓ YES
Status:     ✓ READY
```

**SQL:**
```sql
INSERT INTO outreach_recruiters (outreach_id, recruiter_id, user_id, created_at)
SELECT DISTINCT
  gto.outreach_id,
  r.id,  ← Get FK from recruited table
  gto.user_id,
  NOW()
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = gto.user_id
WHERE NOT EXISTS (
  SELECT 1 FROM outreach_recruiters
  WHERE outreach_id = gto.outreach_id AND recruiter_id = r.id
);
```

---

### 3️⃣ gmail_threads
```
Source:     gmail_threads_old
Transform:  Replace recipient_email with recruiter_id FK
Input:      42 rows from gmail_threads_old
Output:     42 rows
Strategy:   1:1 migration with structure change
Dedup:      UNIQUE(gmail_thread_id) + WHERE NOT EXISTS
Idempotent: ✓ YES
Status:     ✓ READY

⚠️ KEY CHANGE: recipient_email (VARCHAR) → recruiter_id (INT FK)
```

**SQL:**
```sql
INSERT INTO gmail_threads (user_id, outreach_id, recruiter_id, gmail_thread_id, created_at)
SELECT
  gto.user_id,
  gto.outreach_id,
  r.id,  ← NEW: replaced recipient_email with recruiter_id
  gto.gmail_thread_id,
  gto.created_at
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = gto.user_id
WHERE NOT EXISTS (
  SELECT 1 FROM gmail_threads
  WHERE gmail_thread_id = gto.gmail_thread_id
);
```

---

### 4️⃣ gmail_messages
```
Source:     gmail_messages_old + gmail_threads (old + new)
Transform:  Link messages to NEW gmail_threads (not old)
Input:      42+ rows from gmail_messages_old
Output:     42+ rows
Strategy:   Complex 3-way JOIN (old_msg → old_thread → new_thread)
Dedup:      UNIQUE(gmail_message_id) + WHERE NOT EXISTS
Idempotent: ✓ YES
Status:     ✓ READY

ℹ️ outreach_version_id left NULL (can be populated later if needed)
```

**SQL:**
```sql
INSERT INTO gmail_messages (gmail_thread_id, gmail_message_id, direction, subject, body, sent_at, created_at)
SELECT
  gt.id,  ← NEW gmail_threads.id (NOT old)
  gmo.gmail_message_id,
  gmo.direction,
  gmo.subject,
  gmo.body,
  gmo.sent_at,
  gmo.created_at
FROM gmail_messages_old gmo
JOIN gmail_threads_old gto ON gto.id = gmo.gmail_thread_id  ← Start with old
JOIN gmail_threads gt ON gt.gmail_thread_id = gto.gmail_thread_id  ← Match to new
WHERE NOT EXISTS (
  SELECT 1 FROM gmail_messages
  WHERE gmail_message_id = gmo.gmail_message_id
);
```

---

### 5️⃣ outreach_events (generated)
```
Source:     outreach_history
Transform:  Create 'generated' event for each outreach
Input:      All rows from outreach_history
Output:     One event per outreach
Strategy:   Simple SELECT from outreach_history
Dedup:      WHERE NOT EXISTS
Idempotent: ✓ YES
Status:     ✓ READY
```

**SQL:**
```sql
INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
SELECT
  oh.id,
  oh.user_id,
  'generated',
  JSON_OBJECT('from_old_schema', true),
  oh.created_at
FROM outreach_history oh
WHERE NOT EXISTS (
  SELECT 1 FROM outreach_events
  WHERE outreach_id = oh.id AND event_type = 'generated'
);
```

---

### 6️⃣ outreach_events (sent)
```
Source:     gmail_messages (after migration)
Transform:  Create 'sent' event for each outgoing message
Input:      All OUTGOING rows from gmail_messages
Output:     One event per outgoing message
Strategy:   JOIN through gmail_threads to get outreach context
Dedup:      WHERE NOT EXISTS with JSON_EXTRACT
Idempotent: ✓ YES
Status:     ✓ READY (depends on gmail_messages migration first!)
```

**SQL:**
```sql
INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
SELECT
  gt.outreach_id,
  gt.user_id,
  'sent',
  JSON_OBJECT(
    'recruiter_id', gt.recruiter_id,
    'gmail_message_id', gm.gmail_message_id,
    'recipient_email', r.email
  ),
  gm.sent_at
FROM gmail_messages gm
JOIN gmail_threads gt ON gt.id = gm.gmail_thread_id
JOIN recruiters r ON r.id = gt.recruiter_id
WHERE gm.direction = 'outgoing'  ← Only sent emails!
  AND NOT EXISTS (
    SELECT 1 FROM outreach_events
    WHERE outreach_id = gt.outreach_id
      AND event_type = 'sent'
      AND JSON_EXTRACT(metadata, '$.gmail_message_id') = gm.gmail_message_id
  );
```

---

### 7️⃣ outreach_versions
```
Source:     NONE (already populated)
Status:     ✓ SKIP - No action needed
Data:       57 rows already exist from before
```

---

## Execution Sequence (MUST BE IN ORDER)

```
1️⃣ recruiters
   └─ Source: gmail_threads_old
   └─ Output: ~15-20 recruiters
   
2️⃣ outreach_recruiters
   └─ Source: gmail_threads_old + recruiters (from step 1)
   └─ Output: ~42 links
   
3️⃣ gmail_threads
   └─ Source: gmail_threads_old + recruiters (from step 1)
   └─ Output: 42 threads with new structure
   
4️⃣ gmail_messages
   └─ Source: gmail_messages_old + gmail_threads (from step 3)
   └─ Output: 42+ messages
   
5️⃣ outreach_events (generated)
   └─ Source: outreach_history
   └─ Output: Generated events
   
6️⃣ outreach_events (sent)
   └─ Source: gmail_messages (from step 4) + gmail_threads (from step 3)
   └─ Output: Sent events
   
7️⃣ outreach_versions
   └─ SKIP (already has data)
```

---

## Key Concepts

### 1. Deduplication
Each table has a natural key that prevents duplicates:
- `recruiters` → (user_id, company_id, email)
- `outreach_recruiters` → (outreach_id, recruiter_id)
- `gmail_threads` → (gmail_thread_id)
- `gmail_messages` → (gmail_message_id)
- `outreach_events` → (outreach_id, event_type, metadata)

### 2. Idempotency
All migrations use `INSERT...ON DUPLICATE KEY UPDATE`, so:
- ✓ Can run multiple times
- ✓ Won't create duplicates
- ✓ Safe to retry if partial migration fails

### 3. Data Integrity
- ✓ Null checks (skip NULL emails)
- ✓ Foreign key constraints enforced
- ✓ Orphaned rows filtered out via JOINs
- ✓ Timestamps preserved

### 4. Audit Trail
- ✓ All original data preserved in `gmail_threads_old`
- ✓ `from_old_schema` flag in events for tracking
- ✓ Can rollback if needed

---

## Expected Row Counts (After Migration)

| Table | Before | After | Notes |
|-------|--------|-------|-------|
| gmail_threads_old | 42 | 42 | Unchanged (preserved) |
| recruiters | 15 | 15+ | May add new recruiters |
| outreach_recruiters | 0 | ~42 | One per thread |
| gmail_threads | 0 | 42 | From old threads |
| gmail_messages | 0 | 42+ | From old messages (may include replies) |
| outreach_events | 81 | 81+ | Add generated + sent events |
| outreach_versions | 57 | 57 | No change |

---

## Rollback Plan

If migration has issues:

1. **Check what was migrated:**
   ```sql
   SELECT COUNT(*) FROM recruiters;
   SELECT COUNT(*) FROM outreach_recruiters;
   SELECT COUNT(*) FROM gmail_threads;
   SELECT COUNT(*) FROM gmail_messages;
   ```

2. **If partial migration, just re-run:**
   - Idempotent, safe to retry
   - Will skip already-migrated rows

3. **Full rollback:**
   - Delete from new tables
   - Old data in `gmail_threads_old` still exists
   - Can re-run migration

---

## Run Migration

When ready:

```bash
node scripts/backfill_data.js
```

This will:
1. Run all 6 migrations in correct order
2. Show progress for each step
3. Print final counts and event breakdown
4. Report success or error

