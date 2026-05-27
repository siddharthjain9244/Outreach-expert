# Complete Schema Changes - Phase 1 Verification

## Overview

This document details all schema changes required for the 3-level CRM workspace implementation. It serves as a verification checklist before data migration.

---

## Part 1: Existing Tables (No Changes Required)

### users
```sql
-- No changes needed
-- Used by: All user-scoped data
-- Key columns: id, email
```

### companies
```sql
-- No changes needed
-- Used by: All company-scoped data
-- Key columns: id, name
```

### job_descriptions
```sql
-- No changes needed
-- Existing structure preserved
-- Key columns: id, company_id, position, location, job_url, refined_description, raw_description
-- Used by: Outreach creation, job workspace
```

### outreach_history
```sql
-- No changes to structure
-- Key columns: id, job_description_id, company_id, user_id, email_subject, email_body, target_role, status, created_at, updated_at
-- Used by: All outreach tracking, link to new tables
```

---

## Part 2: New Tables Created

### 1. recruiters
```sql
CREATE TABLE IF NOT EXISTS recruiters (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  company_id   INT NOT NULL,
  name         VARCHAR(255) NOT NULL,
  email        VARCHAR(255),
  linkedin_url VARCHAR(500),
  title        VARCHAR(255),
  notes        TEXT,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  INDEX idx_user_company (user_id, company_id)
);
```

**Purpose:** Store recruiter contacts scoped per user+company (not per outreach)
**Key Fields:**
- `user_id` + `company_id` = scope of recruiter
- `email` = unique identifier for matching with gmail_threads
- `name`, `title`, `linkedin_url`, `notes` = editable recruiter metadata

**Usage:**
- Created from existing `gmail_threads_old.recipient_email` during migration
- Updated via API (`PUT /api/recruiters/:id`)
- Linked to outreaches via `outreach_recruiters` table

---

### 2. outreach_recruiters
```sql
CREATE TABLE IF NOT EXISTS outreach_recruiters (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  outreach_id   INT NOT NULL,
  recruiter_id  INT NOT NULL,
  user_id       INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_outreach_recruiter (outreach_id, recruiter_id),
  FOREIGN KEY (outreach_id)  REFERENCES outreach_history(id) ON DELETE CASCADE,
  FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE
);
```

**Purpose:** Link outreach to recruiters (many-to-many)
**Key Fields:**
- `outreach_id` = which outreach
- `recruiter_id` = which recruiter was contacted
- `user_id` = for authorization (user can only link their own outreaches to recruiters)
- UNIQUE constraint = prevent duplicate links

**Usage:**
- Created from `gmail_threads_old` during migration
- Query: "Get all recruiters contacted for outreach X"
- Query: "Get all outreaches sent to recruiter Y"

---

### 3. outreach_versions
```sql
CREATE TABLE IF NOT EXISTS outreach_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  outreach_id INT NOT NULL,
  user_id INT NOT NULL,
  version_number INT NOT NULL,
  email_subject VARCHAR(500) NOT NULL,
  email_body LONGTEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (outreach_id) REFERENCES outreach_history(id) ON DELETE CASCADE,
  INDEX idx_outreach_id (outreach_id),
  INDEX idx_user_id (user_id)
);
```

**Purpose:** Track all versions of an outreach email
**Key Fields:**
- `outreach_id` = which outreach this version belongs to
- `version_number` = 1, 2, 3... (incremented when edited/regenerated)
- `email_subject`, `email_body` = the actual email content for this version
- `created_at` = when this version was created

**Usage:**
- v1 created when outreach is first generated
- New version created when user edits or regenerates
- Linked to `gmail_messages.outreach_version_id` to track which version was sent
- Query: "Get all versions of outreach X"
- Query: "Which version was sent to recruiter Y?"

---

### 4. gmail_threads (NEW STRUCTURE)
```sql
CREATE TABLE IF NOT EXISTS gmail_threads (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  outreach_id   INT NOT NULL,
  recruiter_id  INT NOT NULL,
  gmail_thread_id VARCHAR(255) NOT NULL UNIQUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_outreach_recruiter (outreach_id, recruiter_id),
  FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (outreach_id)  REFERENCES outreach_history(id) ON DELETE CASCADE,
  FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE,
  INDEX idx_gmail_thread_id (gmail_thread_id)
);
```

**Changes from Old Schema:**
- OLD: `id, user_id, outreach_id, recipient_email, gmail_thread_id, created_at`
- NEW: `id, user_id, outreach_id, recruiter_id, gmail_thread_id, created_at`
- **Change:** `recipient_email` → `recruiter_id` (foreign key to recruiters table)
- **Why:** Normalize email addresses, enable recruiter metadata queries

**Key Fields:**
- `recruiter_id` = who this conversation is with (foreign key to recruiters)
- `gmail_thread_id` = Gmail's thread ID (from Gmail API)
- UNIQUE on (outreach_id, recruiter_id) = one conversation thread per outreach per recruiter

**Usage:**
- One thread per recruiter per outreach
- Stores Gmail API's thread ID for fetching messages
- Links all messages in a conversation to one thread
- Query: "Get conversation history for recruiter X on outreach Y"

---

### 5. gmail_messages (NEW STRUCTURE)
```sql
CREATE TABLE IF NOT EXISTS gmail_messages (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  gmail_thread_id     INT NOT NULL,
  gmail_message_id    VARCHAR(255) NOT NULL UNIQUE,
  outreach_version_id INT,
  direction           ENUM('outgoing', 'incoming') NOT NULL,
  subject             VARCHAR(500),
  body                LONGTEXT,
  sent_at             TIMESTAMP NOT NULL,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gmail_thread_id)     REFERENCES gmail_threads(id) ON DELETE CASCADE,
  FOREIGN KEY (outreach_version_id) REFERENCES outreach_versions(id) ON DELETE SET NULL,
  INDEX idx_thread_id (gmail_thread_id),
  INDEX idx_sent_at (sent_at)
);
```

**Changes from Old Schema:**
- OLD: `id, gmail_thread_id, gmail_message_id, direction, subject, body, sent_at, created_at`
- NEW: Added `outreach_version_id` (optional foreign key)
- **Why:** Track which version of the email was sent to recruiter

**Key Fields:**
- `gmail_thread_id` = which conversation this message belongs to (FK to gmail_threads)
- `gmail_message_id` = Gmail's message ID (from Gmail API)
- `outreach_version_id` = if outgoing, which version of the email was sent (NULL for incoming)
- `direction` = 'outgoing' (sent from user) or 'incoming' (reply from recruiter)
- `sent_at` = timestamp from Gmail

**Usage:**
- All messages in a conversation thread
- Incoming: replies from recruiter
- Outgoing: initial email or follow-ups
- Query: "Get all messages in thread X"
- Query: "Get all replies to outreach Y"

---

### 6. outreach_events
```sql
CREATE TABLE IF NOT EXISTS outreach_events (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  outreach_id INT NOT NULL,
  user_id     INT NOT NULL,
  event_type  ENUM(
    'generated', 'edited', 'regenerated',
    'version_saved', 'version_restored',
    'sent', 'recruiter_linked', 'recruiter_unlinked'
  ) NOT NULL,
  metadata    JSON,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (outreach_id) REFERENCES outreach_history(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_outreach_id (outreach_id),
  INDEX idx_created_at (created_at)
);
```

**Purpose:** Immutable timeline of all outreach lifecycle events
**Key Fields:**
- `event_type` = type of event (generated, sent, edited, etc.)
- `metadata` = JSON with event-specific data (e.g., which recruiter, which version)
- `created_at` = when event occurred

**Event Types:**
1. `generated` - Outreach was first created
2. `edited` - User edited the email (new version created)
3. `regenerated` - User regenerated via AI
4. `version_saved` - Explicit version save
5. `version_restored` - User restored a previous version
6. `sent` - Email sent to recruiter (metadata: recruiter_id, gmail_message_id)
7. `recruiter_linked` - Recruiter linked to outreach
8. `recruiter_unlinked` - Recruiter unlinked from outreach

**Usage:**
- Append-only timeline (immutable)
- Query: "Get all events for outreach X" (sorted by created_at)
- Frontend: Display timeline of activities
- Audit trail: Track all changes to outreach

---

## Part 3: Tables Being Renamed

### gmail_threads_old (OLD SCHEMA)
```
From: gmail_threads
To: gmail_threads_old (renamed during restructure_gmail_tables.sql)

Structure:
  id, user_id, outreach_id, recipient_email, gmail_thread_id, created_at
```

**Preserved for:** Data migration reference
**Cleanup:** Deleted after successful migration via `cleanup_old_tables.js`

---

### gmail_messages_old (OLD SCHEMA)
```
From: gmail_messages
To: gmail_messages_old (renamed during restructure_gmail_tables.sql)

Structure:
  id, gmail_thread_id, gmail_message_id, direction, subject, body, sent_at, created_at
```

**Preserved for:** Data migration reference
**Cleanup:** Deleted after successful migration via `cleanup_old_tables.js`

---

## Part 4: Migration Execution Order

### Step 1: Run initial migrations (automatic)
```bash
npm run init-db
```

This executes in order:
1. `add_outreach_versions.sql` - Creates outreach_versions table
2. `restructure_gmail_tables.sql` - Renames old tables, creates new schema
3. `02_backfill_data.sql` - Populates new tables from old data

### Step 2: Verify schema
```sql
-- Check new tables exist
SHOW TABLES;

-- Verify table structures
DESCRIBE recruiters;
DESCRIBE outreach_recruiters;
DESCRIBE gmail_threads;
DESCRIBE gmail_messages;
DESCRIBE outreach_events;
DESCRIBE outreach_versions;
```

### Step 3: Run backfill script (optional, for verification)
```bash
node scripts/backfill_data.js
```

### Step 4: Cleanup old tables (after verification)
```bash
node scripts/cleanup_old_tables.js
```

---

## Verification Checklist

### SQL Schema Verification

- [ ] `outreach_versions` table exists with correct columns
- [ ] `recruiters` table exists with `(user_id, company_id)` index
- [ ] `outreach_recruiters` table exists with UNIQUE constraint
- [ ] `gmail_threads` exists with `recruiter_id` (not `recipient_email`)
- [ ] `gmail_messages` exists with `outreach_version_id` column
- [ ] `outreach_events` exists with ENUM event_type and JSON metadata
- [ ] All foreign keys are correct
- [ ] All indices are created

### Data Relationships

- [ ] recruiters.user_id → users.id
- [ ] recruiters.company_id → companies.id
- [ ] outreach_recruiters.outreach_id → outreach_history.id
- [ ] outreach_recruiters.recruiter_id → recruiters.id
- [ ] outreach_recruiters.user_id → users.id
- [ ] gmail_threads.user_id → users.id
- [ ] gmail_threads.outreach_id → outreach_history.id
- [ ] gmail_threads.recruiter_id → recruiters.id
- [ ] gmail_messages.gmail_thread_id → gmail_threads.id
- [ ] gmail_messages.outreach_version_id → outreach_versions.id (nullable)
- [ ] outreach_versions.outreach_id → outreach_history.id
- [ ] outreach_events.outreach_id → outreach_history.id
- [ ] outreach_events.user_id → users.id

### Migration Status

- [ ] Old tables renamed to `_old` suffix
- [ ] No duplicate records in new tables
- [ ] All recruiter emails extracted correctly
- [ ] All gmail threads migrated with recruiter_id
- [ ] All gmail messages migrated with correct thread links
- [ ] Initial events created for all outreaches

---

## Query Examples (Post-Schema Changes)

### Get all recruiters for a company
```sql
SELECT * FROM recruiters
WHERE user_id = ? AND company_id = ?
ORDER BY name ASC;
```

### Get all recruiters contacted for an outreach
```sql
SELECT DISTINCT r.id, r.name, r.email, r.title, r.linkedin_url
FROM outreach_recruiters gr
JOIN recruiters r ON r.id = gr.recruiter_id
WHERE gr.outreach_id = ? AND gr.user_id = ?;
```

### Get conversation history with a recruiter on an outreach
```sql
SELECT gm.id, gm.direction, gm.subject, gm.body, gm.sent_at, ov.version_number
FROM gmail_threads gt
JOIN gmail_messages gm ON gm.gmail_thread_id = gt.id
LEFT JOIN outreach_versions ov ON ov.id = gm.outreach_version_id
WHERE gt.outreach_id = ? AND gt.recruiter_id = ? AND gt.user_id = ?
ORDER BY gm.sent_at ASC;
```

### Get timeline of all events for an outreach
```sql
SELECT id, event_type, metadata, created_at
FROM outreach_events
WHERE outreach_id = ? AND user_id = ?
ORDER BY created_at ASC;
```

### Get all outreaches with recruiter contact count
```sql
SELECT oh.id, oh.email_subject, COUNT(DISTINCT gr.recruiter_id) as recruiter_count
FROM outreach_history oh
LEFT JOIN outreach_recruiters gr ON gr.outreach_id = oh.id
WHERE oh.user_id = ? AND oh.status = 'active'
GROUP BY oh.id
ORDER BY oh.created_at DESC;
```

---

## File Changes Summary

### SQL Migration Files
- `backend/migrations/add_outreach_versions.sql` - Creates versioning table
- `backend/migrations/restructure_gmail_tables.sql` - Renames old, creates new schema
- `backend/migrations/02_backfill_data.sql` - Populates from old to new

### Scripts
- `backend/scripts/backfill_data.js` - Node.js backfill with logging
- `backend/scripts/cleanup_old_tables.js` - Removes old tables after verification

### Configuration
- `backend/init-db.js` - Updated to include all 3 migrations

---

## Next Steps

1. **Review Schema:** Verify all table structures above match your database design
2. **Test Locally:** Run `npm run init-db` and verify schema created correctly
3. **Data Validation:** Once migrations run, verify data counts and integrity
4. **Frontend Testing:** Test Level 1, 2, 3 pages with migrated data
5. **Cleanup:** Run cleanup script to remove old tables after verification
