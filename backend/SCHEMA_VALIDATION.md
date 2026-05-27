# Schema Validation Checklist

## Pre-Migration: Review All Schema Changes

Use this checklist to verify all schema changes are ready before running `npm run init-db`.

---

## Section 1: Verify Migration Files Exist

```bash
# Run this command to verify all SQL files are in place
ls -la backend/migrations/
```

Expected output:
- [ ] `add_outreach_versions.sql` (504 bytes)
- [ ] `restructure_gmail_tables.sql` (4421 bytes)
- [ ] `02_backfill_data.sql` (5283 bytes)

---

## Section 2: Review SQL File Contents

### File: restructure_gmail_tables.sql

**Purpose:** Rename old tables and create new schema

**What it does:**
1. Renames `gmail_threads` → `gmail_threads_old`
2. Renames `gmail_messages` → `gmail_messages_old`
3. Creates 5 new tables:
   - `recruiters`
   - `outreach_recruiters`
   - `gmail_threads` (new structure)
   - `gmail_messages` (new structure)
   - `outreach_events`

**Review Checklist:**
- [ ] Lines 7-10: Rename statements use `ALTER TABLE IF EXISTS ... RENAME TO`
- [ ] Lines 17-31: `recruiters` table has correct columns and indices
- [ ] Lines 34-44: `outreach_recruiters` table has UNIQUE constraint
- [ ] Lines 51-63: `gmail_threads` has `recruiter_id` (not `recipient_email`)
- [ ] Lines 66-80: `gmail_messages` has `outreach_version_id` column
- [ ] Lines 87-102: `outreach_events` has ENUM for event_type

---

### File: 02_backfill_data.sql

**Purpose:** Populate new tables from old data

**What it does:**
1. INSERT recruiters from `gmail_threads_old.recipient_email`
2. INSERT outreach_recruiters links
3. INSERT gmail_threads with `recruiter_id`
4. INSERT gmail_messages from old structure
5. INSERT outreach_events (generated + sent)

**Review Checklist:**
- [ ] Uses `INSERT ... ON DUPLICATE KEY UPDATE` (safe to re-run)
- [ ] Step 1: Creates recruiters with user_id + company_id scope
- [ ] Step 2: Links outreach to recruiters
- [ ] Step 3: Migrates threads with recruiter_id instead of email
- [ ] Step 4: Migrates messages to new threads
- [ ] Step 5: Creates 'generated' events
- [ ] Step 6: Creates 'sent' events

---

## Section 3: Verify Table Structures

### New Table: recruiters

Should have these columns:
```
id              INT AUTO_INCREMENT PRIMARY KEY
user_id         INT NOT NULL (FK users)
company_id      INT NOT NULL (FK companies)
name            VARCHAR(255) NOT NULL
email           VARCHAR(255)
linkedin_url    VARCHAR(500)
title           VARCHAR(255)
notes           TEXT
created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
INDEX           idx_user_company (user_id, company_id)
```

Verification:
- [ ] Primary key is `id` (AUTO_INCREMENT)
- [ ] `user_id` is indexed with `company_id`
- [ ] Foreign keys reference `users` and `companies`
- [ ] Timestamps are set correctly

---

### New Table: outreach_recruiters

Should have these columns:
```
id              INT AUTO_INCREMENT PRIMARY KEY
outreach_id     INT NOT NULL (FK outreach_history)
recruiter_id    INT NOT NULL (FK recruiters)
user_id         INT NOT NULL (FK users)
created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
UNIQUE          KEY uq_outreach_recruiter (outreach_id, recruiter_id)
```

Verification:
- [ ] Has UNIQUE constraint preventing duplicate (outreach_id, recruiter_id) pairs
- [ ] All three FKs are present: outreach_id, recruiter_id, user_id
- [ ] ON DELETE CASCADE enabled

---

### Modified Table: gmail_threads

**Old Structure:**
```
id, user_id, outreach_id, recipient_email, gmail_thread_id, created_at
```

**New Structure (Should be):**
```
id              INT AUTO_INCREMENT PRIMARY KEY
user_id         INT NOT NULL (FK users)
outreach_id     INT NOT NULL (FK outreach_history)
recruiter_id    INT NOT NULL (FK recruiters)  ← CHANGED (was recipient_email)
gmail_thread_id VARCHAR(255) NOT NULL UNIQUE
created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
UNIQUE          KEY uq_outreach_recruiter (outreach_id, recruiter_id)
```

Verification:
- [ ] Has `recruiter_id` (FK to recruiters), not `recipient_email`
- [ ] Has UNIQUE constraint on gmail_thread_id
- [ ] Has UNIQUE constraint on (outreach_id, recruiter_id)
- [ ] All foreign keys present

---

### Modified Table: gmail_messages

**Old Structure:**
```
id, gmail_thread_id, gmail_message_id, direction, subject, body, sent_at, created_at
```

**New Structure (Should be):**
```
id                  INT AUTO_INCREMENT PRIMARY KEY
gmail_thread_id     INT NOT NULL (FK gmail_threads)
gmail_message_id    VARCHAR(255) NOT NULL UNIQUE
outreach_version_id INT (FK outreach_versions)  ← NEW, NULLABLE
direction           ENUM('outgoing', 'incoming') NOT NULL
subject             VARCHAR(500)
body                LONGTEXT
sent_at             TIMESTAMP NOT NULL
created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
INDEX               idx_thread_id (gmail_thread_id)
INDEX               idx_sent_at (sent_at)
```

Verification:
- [ ] Has `outreach_version_id` column (nullable)
- [ ] `gmail_message_id` is UNIQUE (Gmail's message ID)
- [ ] Both indices are present: `idx_thread_id` and `idx_sent_at`
- [ ] Foreign keys correct

---

### New Table: outreach_versions

Should have these columns:
```
id              INT AUTO_INCREMENT PRIMARY KEY
outreach_id     INT NOT NULL (FK outreach_history)
user_id         INT NOT NULL (FK users)
version_number  INT NOT NULL
email_subject   VARCHAR(500) NOT NULL
email_body      LONGTEXT NOT NULL
created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
INDEX           idx_outreach_id (outreach_id)
INDEX           idx_user_id (user_id)
```

Verification:
- [ ] Tracks all versions of an outreach email
- [ ] version_number increments (1, 2, 3...)
- [ ] Both indices present
- [ ] Foreign keys correct

---

### New Table: outreach_events

Should have these columns:
```
id          INT AUTO_INCREMENT PRIMARY KEY
outreach_id INT NOT NULL (FK outreach_history)
user_id     INT NOT NULL (FK users)
event_type  ENUM('generated', 'edited', 'regenerated', 'version_saved', 
                  'version_restored', 'sent', 'recruiter_linked', 'recruiter_unlinked')
metadata    JSON
created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
INDEX       idx_outreach_id (outreach_id)
INDEX       idx_created_at (created_at)
```

Verification:
- [ ] Has all 8 event types in ENUM
- [ ] metadata column is JSON type
- [ ] Both indices present: outreach_id and created_at
- [ ] Foreign keys correct

---

## Section 4: Verify Foreign Key Relationships

All new/modified tables should have these FKs with ON DELETE CASCADE:

```
Recruiters:
  ✓ user_id → users.id (CASCADE)
  ✓ company_id → companies.id (CASCADE)

Outreach_Recruiters:
  ✓ outreach_id → outreach_history.id (CASCADE)
  ✓ recruiter_id → recruiters.id (CASCADE)
  ✓ user_id → users.id (CASCADE)

Gmail_Threads:
  ✓ user_id → users.id (CASCADE)
  ✓ outreach_id → outreach_history.id (CASCADE)
  ✓ recruiter_id → recruiters.id (CASCADE)

Gmail_Messages:
  ✓ gmail_thread_id → gmail_threads.id (CASCADE)
  ✓ outreach_version_id → outreach_versions.id (SET NULL)

Outreach_Versions:
  ✓ outreach_id → outreach_history.id (CASCADE)
  ✓ user_id → users.id (CASCADE)

Outreach_Events:
  ✓ outreach_id → outreach_history.id (CASCADE)
  ✓ user_id → users.id (CASCADE)
```

Verification Checklist:
- [ ] All FKs use correct ON DELETE action
- [ ] No orphaned foreign key references
- [ ] Parent tables (`users`, `companies`, `outreach_history`) exist and have required rows

---

## Section 5: Verify Old Tables Will Be Renamed

```sql
-- These tables should be renamed during migration:
gmail_threads → gmail_threads_old
gmail_messages → gmail_messages_old

-- These old tables should be preserved for:
- Data verification
- Rollback capability
- Manual data inspection if needed
```

Verification:
- [ ] Migration script uses `ALTER TABLE ... RENAME TO`
- [ ] Old tables are renamed with `_old` suffix
- [ ] Migration script creates new tables AFTER renaming
- [ ] No data loss during rename (MySQL rename is atomic)

---

## Section 6: Pre-Migration Checklist

Before running `npm run init-db`, verify:

### Database State
- [ ] Database `coldreach` exists
- [ ] Current user has permissions to CREATE/ALTER tables
- [ ] Database backup exists (just in case)
- [ ] No active connections to the database

### Files
- [ ] All 3 migration SQL files exist in `backend/migrations/`
- [ ] `backend/init-db.js` includes all 3 migration files in correct order
- [ ] `backend/scripts/backfill_data.js` exists
- [ ] `backend/scripts/cleanup_old_tables.js` exists

### Schema
- [ ] Current `gmail_threads` table can be renamed (not in use)
- [ ] Current `gmail_messages` table can be renamed (not in use)
- [ ] No views depending on `gmail_threads` or `gmail_messages`
- [ ] No triggers on these tables

---

## Section 7: Post-Migration Verification

After running `npm run init-db`, verify:

### Tables Created
```sql
SHOW TABLES;
```
Should include:
- [ ] `recruiters` (new)
- [ ] `outreach_recruiters` (new)
- [ ] `gmail_threads` (new structure)
- [ ] `gmail_messages` (new structure)
- [ ] `outreach_versions` (existing or new)
- [ ] `outreach_events` (new)
- [ ] `gmail_threads_old` (renamed, to be deleted later)
- [ ] `gmail_messages_old` (renamed, to be deleted later)

### Table Structure Verification

```sql
-- Verify recruiters table
DESCRIBE recruiters;
-- Check: has id, user_id, company_id, name, email, linkedin_url, title, notes, created_at, updated_at

-- Verify gmail_threads (NEW - should have recruiter_id, not recipient_email)
DESCRIBE gmail_threads;
-- Check: has recruiter_id (INT), not recipient_email

-- Verify gmail_messages (NEW - should have outreach_version_id)
DESCRIBE gmail_messages;
-- Check: has outreach_version_id (INT, nullable)

-- Verify outreach_events
DESCRIBE outreach_events;
-- Check: has event_type (ENUM), metadata (JSON)

-- Verify old tables are renamed
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_SCHEMA = 'coldreach' 
AND TABLE_NAME LIKE '%_old';
-- Check: should show gmail_threads_old, gmail_messages_old
```

---

## Section 8: Data Integrity Check

After migration, verify data:

```sql
-- Check recruiter count
SELECT COUNT(*) as recruiter_count FROM recruiters;

-- Check outreach-recruiter links
SELECT COUNT(*) as link_count FROM outreach_recruiters;

-- Compare old vs new thread count
SELECT COUNT(*) as old_count FROM gmail_threads_old;
SELECT COUNT(*) as new_count FROM gmail_threads;
-- These should be equal (or old > new if some threads are orphaned)

-- Compare old vs new message count
SELECT COUNT(*) as old_count FROM gmail_messages_old;
SELECT COUNT(*) as new_count FROM gmail_messages;
-- These should be equal (or old > new if some messages are orphaned)

-- Check initial events created
SELECT COUNT(*) as event_count FROM outreach_events;
SELECT event_type, COUNT(*) as count FROM outreach_events GROUP BY event_type;
-- Check: has 'generated' and 'sent' events
```

---

## Section 9: Final Sign-Off

Schema is ready if ALL checkboxes are marked:

- [ ] All 3 migration files exist and are reviewed
- [ ] All new table structures verified
- [ ] All modified table structures verified
- [ ] All foreign key relationships correct
- [ ] All indices created
- [ ] Old tables will be renamed (not deleted)
- [ ] Database backup exists
- [ ] No active connections to database
- [ ] `init-db.js` includes all migrations in correct order
- [ ] Backfill and cleanup scripts exist

**Status: READY FOR DATA MIGRATION** ✓

---

## Running the Migration

When ready, execute:

```bash
cd backend
npm run init-db
```

This will:
1. Connect to database
2. Run `add_outreach_versions.sql`
3. Run `restructure_gmail_tables.sql` (rename old, create new)
4. Run `02_backfill_data.sql` (populate new tables)
5. Disconnect

After completion, verify using checklist in Section 7.
