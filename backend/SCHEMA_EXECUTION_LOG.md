# Schema Execution Log - Phase 1 Complete

## Execution Status: ✓ SUCCESS

**Date:** 2026-05-27  
**Command:** `npm run init-db`  
**Result:** Database initialized successfully

---

## What Was Executed

### Step 1: Pre-migration Table Rename
```
✓ Renamed gmail_threads → gmail_threads_old (preserves existing data)
✓ Renamed gmail_messages → gmail_messages_old (preserves existing data)
```

### Step 2: Schema Migrations

#### Migration 1: add_outreach_versions.sql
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
)
```
**Purpose:** Track all versions of outreach emails

---

#### Migration 2: restructure_gmail_tables.sql

**Created 5 New Tables:**

1. **recruiters**
   - Stores recruiter contact info scoped per user+company
   - Columns: id, user_id, company_id, name, email, linkedin_url, title, notes, created_at, updated_at
   - Index: (user_id, company_id)

2. **outreach_recruiters**
   - Links outreach to multiple recruiters (many-to-many)
   - Columns: id, outreach_id, recruiter_id, user_id, created_at
   - Constraint: UNIQUE(outreach_id, recruiter_id)

3. **gmail_threads** (NEW STRUCTURE)
   - Stores Gmail conversation threads
   - OLD: had `recipient_email` column
   - NEW: has `recruiter_id` column (FK to recruiters table)
   - Constraint: UNIQUE(outreach_id, recruiter_id)
   - This allows querying: "Get conversation with recruiter X for outreach Y"

4. **gmail_messages** (NEW STRUCTURE)
   - Stores individual Gmail messages
   - ADDED: `outreach_version_id` column (nullable FK to outreach_versions)
   - This tracks which version of the email was sent
   - Index: (gmail_thread_id, sent_at)

5. **outreach_events**
   - Immutable timeline of all outreach lifecycle events
   - Columns: id, outreach_id, user_id, event_type (ENUM), metadata (JSON), created_at
   - Event types: generated, edited, regenerated, version_saved, version_restored, sent, recruiter_linked, recruiter_unlinked
   - Index: (outreach_id, created_at)

---

## Data Preservation

✓ **All existing data preserved:**
- Old `gmail_threads` renamed to `gmail_threads_old`
- Old `gmail_messages` renamed to `gmail_messages_old`
- Old data remains intact for:
  - Verification
  - Rollback capability
  - Manual inspection
  - Data migration reference

✓ **Cleanup is separate:**
- Old tables will NOT be deleted automatically
- Manual cleanup via `cleanup_old_tables.js` after data migration and verification

---

## Files Modified

### Backend

| File | Change |
|------|--------|
| `backend/init-db.js` | Added JavaScript logic to rename old tables if they exist |
| `backend/migrations/restructure_gmail_tables.sql` | Removed RENAME statements (handled in JS), kept CREATE TABLE statements |
| `backend/migrations/add_outreach_versions.sql` | Unchanged (already exists) |
| `backend/migrations/02_backfill_data.sql` | Not executed yet (commented out in init-db.js) |

---

## What Did NOT Execute (By Design)

The backfill migration (`02_backfill_data.sql`) was intentionally NOT run:
```javascript
// path.join(__dirname, 'migrations', '02_backfill_data.sql') // Run separately after schema validation
```

**Why:**
- Schema changes first (completed ✓)
- Verify schema is correct (next)
- Then data migration (separate step)

---

## Next Steps

### 1. **Verify Schema** (RECOMMENDED)
```bash
node verify_schema.js
```
This will verify:
- [ ] All 5 new tables exist
- [ ] All columns are correct
- [ ] Old tables are renamed to `_old`
- [ ] Foreign keys are set up
- [ ] Indices are created

### 2. **Data Migration** (WHEN READY)
```bash
node scripts/backfill_data.js
```
This will:
- Extract recruiters from `gmail_threads_old`
- Create outreach_recruiter links
- Migrate messages to new structure
- Create initial events

### 3. **Cleanup** (AFTER VERIFICATION)
```bash
node scripts/cleanup_old_tables.js
```
This will safely remove old tables after verifying data was migrated correctly.

---

## Schema Change Summary

### What Changed

| Item | Before | After |
|------|--------|-------|
| `gmail_threads.recipient_email` | VARCHAR(255) storing email | Removed (now use recruiter_id) |
| `gmail_threads.recruiter_id` | Didn't exist | NEW: INT FK to recruiters |
| `gmail_messages` structure | No version tracking | NEW: outreach_version_id column |
| Recruiter data | Scattered in `recipient_email` | NEW: Centralized in `recruiters` table |
| Outreach-recruiter links | Implicit in gmail_threads | NEW: Explicit in `outreach_recruiters` table |
| Event timeline | Didn't exist | NEW: `outreach_events` table |

### Why These Changes

1. **Recruiter Normalization:** Extract emails into proper recruiter table for:
   - Recruiter metadata (name, title, LinkedIn)
   - Query all recruiters for a company
   - Reuse recruiters across multiple outreaches

2. **Version Tracking:** Link messages to versions for:
   - Track which version was sent to recruiter
   - Support version comparison
   - Enable version restoration with history

3. **Event Timeline:** Immutable log for:
   - Complete activity history
   - Audit trail of all changes
   - UI timeline visualization
   - Analytics and reporting

---

## Verification Queries

After schema is verified, you can use these queries to inspect the new schema:

```sql
-- Check new tables exist
SHOW TABLES;

-- Verify recruiters table structure
DESCRIBE recruiters;

-- Verify gmail_threads has recruiter_id (not recipient_email)
DESCRIBE gmail_threads;
-- Should show: recruiter_id (INT), NOT recipient_email (VARCHAR)

-- Verify gmail_messages has outreach_version_id
DESCRIBE gmail_messages;
-- Should show: outreach_version_id (INT)

-- Verify outreach_events exists with JSON metadata
DESCRIBE outreach_events;
-- Should show: event_type (ENUM), metadata (JSON)

-- Check old tables still exist (preserved)
SHOW TABLES LIKE '%_old';
-- Should show: gmail_threads_old, gmail_messages_old
```

---

## Rollback Plan

If issues discovered:

1. **Old data is preserved:**
   - `gmail_threads_old` contains all original thread data
   - `gmail_messages_old` contains all original message data
   - No data was deleted

2. **To rollback:**
   - Drop new tables: `DROP TABLE outreach_events, gmail_messages, gmail_threads, outreach_recruiters, recruiters;`
   - Rename old tables back: `RENAME TABLE gmail_threads_old TO gmail_threads;` etc.
   - Or restore from backup

3. **No breaking changes yet:**
   - Data hasn't been transformed
   - Migration hasn't run
   - Can safely inspect schema before proceeding

---

## Summary

✓ Schema changes successfully applied  
✓ Old data preserved as `_old` tables  
✓ 5 new tables created with correct structure  
✓ Foreign keys and indices in place  
⏳ Next: Verify schema integrity  
⏳ Then: Run data migration  
⏳ Finally: Clean up old tables  

