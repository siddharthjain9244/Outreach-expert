# Schema Reference - Before & After

## Quick Lookup: What Changed?

### Gmail Threads

**BEFORE (Old Schema)**
```
gmail_threads
├── id (INT PK)
├── user_id (INT FK users)
├── outreach_id (INT FK outreach_history)
├── recipient_email (VARCHAR) ← EMAIL ADDRESS STORED DIRECTLY
├── gmail_thread_id (VARCHAR)
└── created_at (TIMESTAMP)
```

**AFTER (New Schema)**
```
gmail_threads
├── id (INT PK)
├── user_id (INT FK users)
├── outreach_id (INT FK outreach_history)
├── recruiter_id (INT FK recruiters) ← NOW REFERENCES RECRUITER
├── gmail_thread_id (VARCHAR)
├── created_at (TIMESTAMP)
└── UNIQUE (outreach_id, recruiter_id)
```

**What Changed:**
- `recipient_email` → `recruiter_id` (normalized to FK)
- Added UNIQUE constraint on (outreach_id, recruiter_id)
- Why: Enables recruiter queries and prevents multiple threads per recruiter per outreach

---

### Gmail Messages

**BEFORE (Old Schema)**
```
gmail_messages
├── id (INT PK)
├── gmail_thread_id (INT FK gmail_threads)
├── gmail_message_id (VARCHAR UNIQUE)
├── direction (ENUM: incoming/outgoing)
├── subject (VARCHAR)
├── body (LONGTEXT)
├── sent_at (TIMESTAMP)
└── created_at (TIMESTAMP)
```

**AFTER (New Schema)**
```
gmail_messages
├── id (INT PK)
├── gmail_thread_id (INT FK gmail_threads)
├── gmail_message_id (VARCHAR UNIQUE)
├── outreach_version_id (INT FK outreach_versions) ← NEW, OPTIONAL
├── direction (ENUM: incoming/outgoing)
├── subject (VARCHAR)
├── body (LONGTEXT)
├── sent_at (TIMESTAMP)
└── created_at (TIMESTAMP)
```

**What Changed:**
- Added `outreach_version_id` (nullable FK to outreach_versions)
- Why: Track which version of the email was sent to recruiter

---

## NEW Tables (5 New Tables)

### 1. recruiters (NEW)
```
recruiters
├── id (INT PK AUTO_INCREMENT)
├── user_id (INT FK users)
├── company_id (INT FK companies)
├── name (VARCHAR 255)
├── email (VARCHAR 255)
├── linkedin_url (VARCHAR 500)
├── title (VARCHAR 255)
├── notes (TEXT)
├── created_at (TIMESTAMP DEFAULT NOW)
├── updated_at (TIMESTAMP ON UPDATE NOW)
├── INDEX (user_id, company_id)
└── FK: user_id → users.id (CASCADE)
    FK: company_id → companies.id (CASCADE)
```

**Purpose:** Contact info for recruiters, scoped per user+company

---

### 2. outreach_recruiters (NEW)
```
outreach_recruiters
├── id (INT PK AUTO_INCREMENT)
├── outreach_id (INT FK outreach_history)
├── recruiter_id (INT FK recruiters)
├── user_id (INT FK users)
├── created_at (TIMESTAMP DEFAULT NOW)
├── UNIQUE (outreach_id, recruiter_id)
├── FK: outreach_id → outreach_history.id (CASCADE)
├── FK: recruiter_id → recruiters.id (CASCADE)
└── FK: user_id → users.id (CASCADE)
```

**Purpose:** Link outreach to recruiters (many-to-many)

---

### 3. outreach_versions (NEW)
```
outreach_versions
├── id (INT PK AUTO_INCREMENT)
├── outreach_id (INT FK outreach_history)
├── user_id (INT FK users)
├── version_number (INT)
├── email_subject (VARCHAR 500)
├── email_body (LONGTEXT)
├── created_at (TIMESTAMP DEFAULT NOW)
├── INDEX (outreach_id)
├── INDEX (user_id)
├── FK: outreach_id → outreach_history.id (CASCADE)
└── FK: user_id → users.id (CASCADE)
```

**Purpose:** Track all versions of an outreach email

---

### 4. outreach_events (NEW)
```
outreach_events
├── id (INT PK AUTO_INCREMENT)
├── outreach_id (INT FK outreach_history)
├── user_id (INT FK users)
├── event_type (ENUM)
│   ├── 'generated'
│   ├── 'edited'
│   ├── 'regenerated'
│   ├── 'version_saved'
│   ├── 'version_restored'
│   ├── 'sent'
│   ├── 'recruiter_linked'
│   └── 'recruiter_unlinked'
├── metadata (JSON)
├── created_at (TIMESTAMP DEFAULT NOW)
├── INDEX (outreach_id)
├── INDEX (created_at)
├── FK: outreach_id → outreach_history.id (CASCADE)
└── FK: user_id → users.id (CASCADE)
```

**Purpose:** Immutable timeline of all outreach events

---

### 5. Renamed Tables

**BEFORE:**
- `gmail_threads`
- `gmail_messages`

**AFTER:**
- `gmail_threads_old` (renamed, preserved for migration)
- `gmail_messages_old` (renamed, preserved for migration)

**Then created new:**
- `gmail_threads` (new structure with recruiter_id)
- `gmail_messages` (new structure with outreach_version_id)

---

## Unused/Unchanged Tables

These tables exist but are not modified:

```
users              → No changes
companies          → No changes
job_descriptions   → No changes
outreach_history   → No changes (linked via PK from new tables)
```

---

## Entity Relationship Summary

```
users
  ├─→ companies
  │     ├─→ job_descriptions
  │     │     └─→ outreach_history
  │     │           ├─→ outreach_recruiters (many)
  │     │           │     └─→ recruiters (many)
  │     │           │           └─→ gmail_threads (per recruiter)
  │     │           │                 └─→ gmail_messages (many)
  │     │           ├─→ outreach_versions (many)
  │     │           └─→ outreach_events (many)
  │     └─→ recruiters
  │           └─→ outreach_recruiters (many)
```

---

## Column-by-Column Changes

### Table: gmail_threads

| Old Column | New Column | Change | Reason |
|---|---|---|---|
| `id` | `id` | ✓ No change | Primary key preserved |
| `user_id` | `user_id` | ✓ No change | Authorization |
| `outreach_id` | `outreach_id` | ✓ No change | Scope |
| `recipient_email` | `recruiter_id` | ✗ REPLACED | Normalize to FK |
| `gmail_thread_id` | `gmail_thread_id` | ✓ No change | Gmail API reference |
| `created_at` | `created_at` | ✓ No change | Timestamp |
| (none) | UNIQUE(outreach_id, recruiter_id) | ✓ ADDED | Prevent duplicates |

### Table: gmail_messages

| Old Column | New Column | Change | Reason |
|---|---|---|---|
| `id` | `id` | ✓ No change | Primary key preserved |
| `gmail_thread_id` | `gmail_thread_id` | ✓ No change | Thread reference |
| `gmail_message_id` | `gmail_message_id` | ✓ No change | Gmail API ID |
| (none) | `outreach_version_id` | ✓ ADDED | Track which version was sent |
| `direction` | `direction` | ✓ No change | Message type |
| `subject` | `subject` | ✓ No change | Email subject |
| `body` | `body` | ✓ No change | Email body |
| `sent_at` | `sent_at` | ✓ No change | Timestamp |
| `created_at` | `created_at` | ✓ No change | Timestamp |

---

## Migration Impact Summary

### Data Preservation

- ✓ All old message data preserved (old tables remain as `_old`)
- ✓ All old thread data preserved
- ✓ No data loss during migration
- ✓ Can rollback if issues found

### Data Transformation

| From | To | How |
|---|---|---|
| `gmail_threads.recipient_email` | `recruiters.email` | Extracted during backfill |
| `gmail_threads.recipient_email` | `gmail_threads.recruiter_id` | Matched via email during backfill |
| (new) | `outreach_recruiters` | Created from each unique (outreach, recruiter) pair |
| (new) | `outreach_events` | Generated from outreach creation time and message times |
| (new) | `outreach_versions` | v1 = current email from outreach_history |

---

## SQL Execution Order

```
1. add_outreach_versions.sql
   └─→ CREATE TABLE outreach_versions

2. restructure_gmail_tables.sql
   ├─→ ALTER TABLE gmail_threads RENAME TO gmail_threads_old
   ├─→ ALTER TABLE gmail_messages RENAME TO gmail_messages_old
   ├─→ CREATE TABLE recruiters
   ├─→ CREATE TABLE outreach_recruiters
   ├─→ CREATE TABLE gmail_threads (new)
   ├─→ CREATE TABLE gmail_messages (new)
   └─→ CREATE TABLE outreach_events

3. 02_backfill_data.sql
   ├─→ INSERT INTO recruiters (from gmail_threads_old)
   ├─→ INSERT INTO outreach_recruiters (from gmail_threads_old)
   ├─→ INSERT INTO gmail_threads (from gmail_threads_old)
   ├─→ INSERT INTO gmail_messages (from gmail_messages_old)
   ├─→ INSERT INTO outreach_events (generated events)
   └─→ INSERT INTO outreach_events (sent events)
```

---

## Quick SQL Verification

Run these commands to verify schema is correct:

```sql
-- Check outreach_versions
DESCRIBE outreach_versions;
-- Should have: id, outreach_id, user_id, version_number, email_subject, email_body, created_at

-- Check recruiters
DESCRIBE recruiters;
-- Should have: id, user_id, company_id, name, email, linkedin_url, title, notes, created_at, updated_at

-- Check outreach_recruiters
DESCRIBE outreach_recruiters;
-- Should have: id, outreach_id, recruiter_id, user_id, created_at

-- Check gmail_threads (NEW - not OLD)
DESCRIBE gmail_threads;
-- Should have: id, user_id, outreach_id, recruiter_id, gmail_thread_id, created_at
-- Should NOT have: recipient_email

-- Check gmail_messages (NEW - not OLD)
DESCRIBE gmail_messages;
-- Should have: id, gmail_thread_id, gmail_message_id, outreach_version_id, direction, subject, body, sent_at, created_at

-- Check outreach_events
DESCRIBE outreach_events;
-- Should have: id, outreach_id, user_id, event_type, metadata, created_at

-- Verify old tables are renamed
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_SCHEMA = 'coldreach' 
AND TABLE_NAME LIKE '%old';
-- Should show: gmail_threads_old, gmail_messages_old
```

---

## Rollback Instructions (If Needed)

If schema creation fails:

1. **Before cleanup script:** Old tables still exist as `_old`
   ```sql
   -- Can query old data
   SELECT COUNT(*) FROM gmail_threads_old;
   SELECT COUNT(*) FROM gmail_messages_old;
   ```

2. **To restore from backup:**
   ```sql
   -- If you have a backup, restore it:
   mysql -u root -p coldreach < backup.sql
   ```

3. **To drop new tables and retry:**
   ```sql
   DROP TABLE IF EXISTS outreach_events;
   DROP TABLE IF EXISTS gmail_messages;
   DROP TABLE IF EXISTS gmail_threads;
   DROP TABLE IF EXISTS outreach_recruiters;
   DROP TABLE IF EXISTS recruiters;
   
   -- Then re-run: npm run init-db
   ```
