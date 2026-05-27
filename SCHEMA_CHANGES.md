# Database Schema Changes - Complete Reference

## Overview
All table changes are handled in a single migration: `backend/migrations/restructure_gmail_tables.sql`

This migration:
1. Preserves old data by renaming tables with `_old` suffix
2. Creates 5 new tables with correct structure
3. Maintains all foreign key relationships

---

## Migration File Execution Order

```
init-db.js runs:
1. add_outreach_versions.sql (existing)
2. restructure_gmail_tables.sql (NEW - replaces add_crm_tables.sql)
```

---

## TABLE CHANGES SUMMARY

### ❌ TABLES RENAMED TO PRESERVE OLD DATA

#### `gmail_threads` → `gmail_threads_old`
**OLD STRUCTURE** (preserved for reference):
```sql
id              INT PRIMARY KEY
gmail_thread_id VARCHAR(255)
recipient_email VARCHAR(255)
sent_at         TIMESTAMP
... (any other columns)
```

**Reason for change**: Need to restructure to link to recruiters and outreaches

---

#### `gmail_messages` → `gmail_messages_old`
**OLD STRUCTURE** (preserved for reference):
```sql
id              INT PRIMARY KEY
gmail_thread_id INT
from            VARCHAR(255)
to              VARCHAR(255)
body            LONGTEXT
direction       ENUM('outgoing', 'incoming')
sent_at         TIMESTAMP
... (any other columns)
```

**Reason for change**: Need to add outreach_version_id and gmail_message_id columns

---

### ✅ NEW TABLES CREATED

#### 1. `recruiters` (NEW)
```sql
id              INT AUTO_INCREMENT PRIMARY KEY
user_id         INT NOT NULL (FK → users.id)
company_id      INT NOT NULL (FK → companies.id)
name            VARCHAR(255) NOT NULL
email           VARCHAR(255)
linkedin_url    VARCHAR(500)
title           VARCHAR(255)
notes           TEXT
created_at      TIMESTAMP
updated_at      TIMESTAMP

UNIQUE: user_id + company_id + email
INDEX: user_id, company_id
```

**Purpose**: Centralized recruiter contact database

---

#### 2. `outreach_recruiters` (NEW)
```sql
id            INT AUTO_INCREMENT PRIMARY KEY
outreach_id   INT NOT NULL (FK → outreach_history.id)
recruiter_id  INT NOT NULL (FK → recruiters.id)
user_id       INT NOT NULL (FK → users.id)
created_at    TIMESTAMP

UNIQUE: outreach_id + recruiter_id
INDEX: outreach_id, recruiter_id, user_id
```

**Purpose**: Links outreaches to recruited contacts

---

#### 3. `gmail_threads` (NEW - REPLACES OLD)
```sql
id              INT AUTO_INCREMENT PRIMARY KEY
user_id         INT NOT NULL (FK → users.id)
outreach_id     INT NOT NULL (FK → outreach_history.id)
recruiter_id    INT NOT NULL (FK → recruiters.id)
gmail_thread_id VARCHAR(255) NOT NULL UNIQUE
created_at      TIMESTAMP

UNIQUE: outreach_id + recruiter_id
INDEX: gmail_thread_id, user_id
```

**What Changed**:
- ❌ Removed: `recipient_email` (now via recruiter_id FK)
- ❌ Removed: `sent_at` (moved to gmail_messages)
- ✅ Added: `user_id`, `outreach_id`, `recruiter_id`
- ✅ Added: Foreign keys to link data properly

---

#### 4. `gmail_messages` (NEW - REPLACES OLD)
```sql
id                  INT AUTO_INCREMENT PRIMARY KEY
gmail_thread_id     INT NOT NULL (FK → gmail_threads.id)
gmail_message_id    VARCHAR(255) NOT NULL UNIQUE
outreach_version_id INT (FK → outreach_versions.id, nullable)
direction           ENUM('outgoing', 'incoming') NOT NULL
subject             VARCHAR(500)
body                LONGTEXT
sent_at             TIMESTAMP NOT NULL
created_at          TIMESTAMP

INDEX: gmail_thread_id, sent_at
```

**What Changed**:
- ❌ Removed: `from`, `to` (implicit in thread relationship)
- ✅ Added: `gmail_message_id` (unique Gmail API identifier)
- ✅ Added: `outreach_version_id` (tracks which version was sent)
- ✅ Added: `subject` (email subject line)
- ✅ Added: FK to gmail_threads
- ✅ Moved: `sent_at` from gmail_threads

---

#### 5. `outreach_events` (NEW)
```sql
id          INT AUTO_INCREMENT PRIMARY KEY
outreach_id INT NOT NULL (FK → outreach_history.id)
user_id     INT NOT NULL (FK → users.id)
event_type  ENUM(
              'generated',
              'edited',
              'regenerated',
              'version_saved',
              'version_restored',
              'sent',
              'recruiter_linked',
              'recruiter_unlinked'
            ) NOT NULL
metadata    JSON
created_at  TIMESTAMP

INDEX: outreach_id, created_at
```

**Purpose**: Immutable timeline of all outreach events

---

## UNTOUCHED TABLES (No Changes)

```
✓ users           (no changes)
✓ companies       (no changes)
✓ job_descriptions (no changes)
✓ outreach_history (no changes)
✓ outreach_versions (no changes)
```

---

## RELATIONSHIP DIAGRAM

**Old Data Preservation**:
```
gmail_threads_old (backup of old structure)
gmail_messages_old (backup of old structure)
```

**New CRM Structure**:
```
users
  ├── recruiters
  │     └── outreach_recruiters
  │
  ├── outreach_history
  │     ├── outreach_recruiters
  │     ├── outreach_versions
  │     │     └── gmail_messages
  │     └── outreach_events
  │
  └── gmail_threads (user_id + outreach_id + recruiter_id)
        └── gmail_messages
              └── outreach_versions (optional)
```

---

## MIGRATION EXECUTION

Run migrations:
```bash
npm run init-db
```

This will:
1. ✓ Rename old `gmail_threads` to `gmail_threads_old`
2. ✓ Rename old `gmail_messages` to `gmail_messages_old`
3. ✓ Create 5 new tables
4. ✓ Set up all foreign key relationships
5. ✓ Create indices for performance

---

## DATA PRESERVATION

Old data is safe in:
- `gmail_threads_old` - preserved for reference during Phase 2 migration
- `gmail_messages_old` - preserved for reference during Phase 2 migration

Use these tables in Phase 2 to backfill data into new structure.

---

## Post-Migration Verification

After running `npm run init-db`, verify:

```sql
-- Check new tables exist
SHOW TABLES LIKE '%_old';     -- Should show: gmail_threads_old, gmail_messages_old
SHOW TABLES LIKE 'recruiter%'; -- Should show: recruiters, outreach_recruiters
SHOW TABLES LIKE 'gmail%';     -- Should show: gmail_threads, gmail_messages
SHOW TABLES LIKE '%event%';    -- Should show: outreach_events

-- Check old data is preserved
SELECT COUNT(*) FROM gmail_threads_old;
SELECT COUNT(*) FROM gmail_messages_old;

-- Check new tables are empty (until Phase 2 migration)
SELECT COUNT(*) FROM recruiters;        -- Should be 0
SELECT COUNT(*) FROM outreach_recruiters; -- Should be 0
SELECT COUNT(*) FROM gmail_threads;     -- Should be 0
SELECT COUNT(*) FROM gmail_messages;    -- Should be 0
SELECT COUNT(*) FROM outreach_events;   -- Should be 0
```

