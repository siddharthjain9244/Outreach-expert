# Data Migration Strategy - Phase 2

## Overview

This document outlines the process for migrating existing data from the old Gmail schema to the new 3-level CRM hierarchy schema.

## Migration Flow

```
Old Schema              New Schema
─────────────────────────────────────
gmail_threads_old   → gmail_threads (with recruiter_id)
gmail_messages_old  → gmail_messages (with gmail_threads.id)
                    → recruiters (extracted from emails)
                    → outreach_recruiters (linking outreach to recruiters)
                    → outreach_events (tracking all changes)
```

## Pre-Migration Checklist

- [ ] Database is backed up
- [ ] No active connections to CRM endpoints
- [ ] `npm run init-db` has been run (creates new schema)
- [ ] Old tables are renamed to `_old` suffix

## Migration Steps

### Step 1: Automatic Migration via init-db.js

The migration runs automatically when you initialize the database:

```bash
cd backend
npm run init-db
```

This executes three migration files in order:
1. `migrations/add_outreach_versions.sql` - Existing versioning structure
2. `migrations/restructure_gmail_tables.sql` - Rename old tables, create new schema
3. `migrations/02_backfill_data.sql` - Backfill data from old to new tables

**What happens:**
- Old tables renamed: `gmail_threads → gmail_threads_old`, `gmail_messages → gmail_messages_old`
- New tables created with proper foreign keys and indices
- Data automatically inserted into new tables using SQL INSERT...SELECT statements
- Initial events created for all existing outreaches

### Step 2: Optional: Run Node.js Backfill Script

For additional verification and detailed logging:

```bash
cd backend
node scripts/backfill_data.js
```

This script:
- Re-runs the same migration logic with enhanced logging
- Provides detailed verification statistics
- Shows count of records migrated by type
- Breaks down events by type (generated, sent, etc.)
- Can be safely re-run (uses INSERT...ON DUPLICATE KEY UPDATE)

### Step 3: Verify Migration

Check that data migrated correctly:

```bash
# In MySQL
USE coldreach;

# Verify recruiter count
SELECT COUNT(*) as recruiter_count FROM recruiters;

# Verify outreach-recruiter links
SELECT COUNT(*) as link_count FROM outreach_recruiters;

# Verify gmail threads
SELECT COUNT(*) as thread_count FROM gmail_threads;
SELECT COUNT(*) as old_thread_count FROM gmail_threads_old;

# Verify gmail messages
SELECT COUNT(*) as message_count FROM gmail_messages;
SELECT COUNT(*) as old_message_count FROM gmail_messages_old;

# Verify events
SELECT COUNT(*) as event_count FROM outreach_events;
SELECT event_type, COUNT(*) FROM outreach_events GROUP BY event_type;

# Sample: Check a specific outreach
SELECT oh.id, oh.email_subject, COUNT(DISTINCT gr.recruiter_id) as recruiter_count
FROM outreach_history oh
LEFT JOIN outreach_recruiters gr ON gr.outreach_id = oh.id
GROUP BY oh.id
LIMIT 10;
```

### Step 4: Test in Frontend

1. Navigate to `/dashboard/history` (Level 1)
   - Should see companies with aggregated stats
   - Stats should match database counts

2. Click a company → `/dashboard/history/company/[id]` (Level 2)
   - Should see all job opportunities
   - Job counts should show recruiters contacted

3. Click a job → `/dashboard/history/company/[id]/job/[jobId]` (Level 3)
   - Should see all recruiters contacted for this job
   - Should see timeline of all events (generated, sent, etc.)
   - Should see all email versions sent

### Step 5: Cleanup Old Tables (After Verification)

Once you've verified everything works, clean up the old tables:

```bash
cd backend
node scripts/cleanup_old_tables.js
```

**CAUTION:** This permanently deletes the old tables. Only run after:
- All data verified in new schema
- Frontend tested and working
- Backups created

The script will verify record counts match before deleting.

## Data Mapping

### Recruiters Table

**Source:** `gmail_threads_old.recipient_email`

```sql
INSERT INTO recruiters (user_id, company_id, name, email, created_at)
SELECT DISTINCT
  gto.user_id,
  oh.company_id,
  SUBSTRING_INDEX(gto.recipient_email, '@', 1) as name,  -- Extract name from email
  gto.recipient_email as email,
  NOW()
FROM gmail_threads_old gto
JOIN outreach_history oh ON oh.id = gto.outreach_id;
```

**Important:** 
- Recruiter name is extracted from email local part (before @)
- Can be edited later via API
- Scoped per user + company
- Duplicates prevented with unique constraint

### Outreach Recruiters Link

**Source:** `gmail_threads_old` → `outreach_history`

```sql
INSERT INTO outreach_recruiters (outreach_id, recruiter_id, user_id)
SELECT DISTINCT
  gto.outreach_id,
  r.id,
  gto.user_id
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email;
```

**Important:**
- Links outreach to recruiter (one outreach can have multiple recruiters)
- User_id included for authorization
- Unique constraint prevents duplicates

### Gmail Threads

**Source:** `gmail_threads_old` → New structure with `recruiter_id`

```sql
INSERT INTO gmail_threads (user_id, outreach_id, recruiter_id, gmail_thread_id)
SELECT
  gto.user_id,
  gto.outreach_id,
  r.id as recruiter_id,
  gto.gmail_thread_id
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email;
```

**Important:**
- `recruiter_id` now stored directly in thread record
- One thread per recruiter per outreach (unique constraint)
- `gmail_thread_id` from Gmail API preserved

### Gmail Messages

**Source:** `gmail_messages_old` → New structure with thread relationship

```sql
INSERT INTO gmail_messages (gmail_thread_id, gmail_message_id, direction, subject, body, sent_at)
SELECT
  gt.id,
  gmo.gmail_message_id,
  gmo.direction,
  gmo.subject,
  gmo.body,
  gmo.sent_at
FROM gmail_messages_old gmo
JOIN gmail_threads_old gto ON gto.id = gmo.gmail_thread_id
JOIN gmail_threads gt ON gt.gmail_thread_id = gto.gmail_thread_id;
```

**Important:**
- `gmail_message_id` from Gmail API preserved
- `direction` field preserved (incoming/outgoing)
- Links to new `gmail_threads.id` (not old schema id)
- `outreach_version_id` initially NULL (can be set manually if needed)

### Outreach Events

**Source:** Generated from `outreach_history` and `gmail_messages`

#### Generation Events
```sql
INSERT INTO outreach_events (outreach_id, user_id, event_type, created_at)
SELECT oh.id, oh.user_id, 'generated', oh.created_at
FROM outreach_history oh;
```

#### Sent Events
```sql
INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
SELECT
  gt.outreach_id,
  gt.user_id,
  'sent',
  JSON_OBJECT('recruiter_id', gt.recruiter_id, 'gmail_message_id', gm.gmail_message_id),
  gm.sent_at
FROM gmail_messages gm
JOIN gmail_threads gt ON gt.id = gm.gmail_thread_id
WHERE gm.direction = 'outgoing';
```

**Important:**
- `generated` event created for each outreach at creation time
- `sent` event created for each outgoing message
- Other events (edited, regenerated, version_saved, etc.) can be created via API
- Immutable timeline (events are append-only)

## Idempotency

All migration scripts use `INSERT ... ON DUPLICATE KEY UPDATE` to ensure:
- Scripts can be safely re-run
- No duplicate records created
- Existing data not overwritten

## Troubleshooting

### Issue: Foreign Key Constraint Errors

**Cause:** Referential integrity violated during migration

**Solution:**
1. Check that parent records exist before child records
2. Verify `outreach_history` records exist for all `gmail_threads_old`
3. Check `users` and `companies` tables are populated

```sql
-- Check for orphaned threads
SELECT * FROM gmail_threads_old gto
WHERE NOT EXISTS (
  SELECT 1 FROM outreach_history oh
  WHERE oh.id = gto.outreach_id
);
```

### Issue: Recruiter Count Mismatch

**Cause:** Duplicate emails or NULL values in `gmail_threads_old`

**Solution:**
1. Check for NULL recipient_emails:
```sql
SELECT COUNT(*) FROM gmail_threads_old WHERE recipient_email IS NULL;
```

2. Check for duplicates:
```sql
SELECT recipient_email, COUNT(*) as cnt
FROM gmail_threads_old
GROUP BY recipient_email
HAVING cnt > 1;
```

### Issue: Message Count Mismatch

**Cause:** Orphaned messages in old schema

**Solution:**
1. Check for orphaned messages:
```sql
SELECT COUNT(*) FROM gmail_messages_old gmo
WHERE NOT EXISTS (
  SELECT 1 FROM gmail_threads_old gto
  WHERE gto.id = gmo.gmail_thread_id
);
```

## Post-Migration

After successful migration:

1. **Update API Endpoints**
   - All company/recruiter/outreach endpoints now use new schema
   - No code changes needed (already implemented)

2. **Frontend Pages Active**
   - Level 1: `/dashboard/history` - Company list
   - Level 2: `/dashboard/history/company/[id]` - Job list
   - Level 3: `/dashboard/history/company/[id]/job/[jobId]` - Job workspace

3. **Going Forward**
   - All new outreaches use new schema automatically
   - All recruiter/job operations tracked in `outreach_events`
   - Complete conversation history preserved per recruiter per outreach

## Rollback Plan

If migration fails and you need to rollback:

1. Don't run the cleanup script
2. Old tables remain as `gmail_threads_old` and `gmail_messages_old`
3. Can restore old schema or investigate issue
4. Restore from backup if needed
5. Reset and re-run init-db.js

**Note:** New tables won't be dropped, so you'll need to either:
- Manual cleanup of new tables, or
- Restore full database from backup before init-db
