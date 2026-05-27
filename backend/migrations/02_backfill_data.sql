-- ============================================
-- PHASE 2: Data Migration Script
-- Backfill new tables from old schema
-- ============================================

-- ============================================
-- Step 1: Create Recruiters from Old Data
-- Extract unique recruiter email addresses from gmail_threads_old
-- ============================================

INSERT INTO recruiters (user_id, company_id, name, email, created_at)
SELECT DISTINCT
  gto.user_id,
  oh.company_id,
  COALESCE(SUBSTRING_INDEX(gto.recipient_email, '@', 1), gto.recipient_email) as name,
  gto.recipient_email as email,
  NOW()
FROM gmail_threads_old gto
JOIN outreach_history oh ON oh.id = gto.outreach_id
WHERE gto.recipient_email NOT IN (
  SELECT email FROM recruiters WHERE email IS NOT NULL
)
AND gto.recipient_email IS NOT NULL
ON DUPLICATE KEY UPDATE id=id;

-- ============================================
-- Step 2: Link Outreaches to Recruiters
-- Create outreach_recruiters entries from old gmail_threads
-- ============================================

INSERT INTO outreach_recruiters (outreach_id, recruiter_id, user_id, created_at)
SELECT DISTINCT
  gto.outreach_id,
  r.id,
  gto.user_id,
  NOW()
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = gto.user_id
WHERE NOT EXISTS (
  SELECT 1 FROM outreach_recruiters
  WHERE outreach_id = gto.outreach_id AND recruiter_id = r.id
)
ON DUPLICATE KEY UPDATE id=id;

-- ============================================
-- Step 3: Migrate Gmail Threads
-- Transfer old threads to new structure with recruiter_id
-- ============================================

INSERT INTO gmail_threads (user_id, outreach_id, recruiter_id, gmail_thread_id, created_at)
SELECT
  gto.user_id,
  gto.outreach_id,
  r.id as recruiter_id,
  gto.gmail_thread_id,
  gto.created_at
FROM gmail_threads_old gto
JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = gto.user_id
WHERE NOT EXISTS (
  SELECT 1 FROM gmail_threads
  WHERE gmail_thread_id = gto.gmail_thread_id
)
ON DUPLICATE KEY UPDATE id=id;

-- ============================================
-- Step 4: Migrate Gmail Messages
-- Transfer messages with proper thread_id and direction inference
-- ============================================

INSERT INTO gmail_messages (gmail_thread_id, gmail_message_id, direction, subject, body, sent_at, created_at)
SELECT
  gt.id,
  gmo.gmail_message_id,
  gmo.direction,
  gmo.subject,
  gmo.body,
  gmo.sent_at,
  gmo.created_at
FROM gmail_messages_old gmo
JOIN gmail_threads gto ON gto.id = gmo.gmail_thread_id
JOIN gmail_threads gt ON gt.gmail_thread_id = gto.gmail_thread_id
WHERE NOT EXISTS (
  SELECT 1 FROM gmail_messages
  WHERE gmail_message_id = gmo.gmail_message_id
)
ON DUPLICATE KEY UPDATE id=id;

-- ============================================
-- Step 5: Create Initial Outreach Events
-- Log 'generated' event for each outreach at creation time
-- ============================================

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
)
ON DUPLICATE KEY UPDATE id=id;

-- ============================================
-- Step 6: Log Sent Events from Gmail Messages
-- Create 'sent' event for each outgoing message
-- ============================================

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
WHERE gm.direction = 'outgoing'
AND NOT EXISTS (
  SELECT 1 FROM outreach_events
  WHERE outreach_id = gt.outreach_id
    AND event_type = 'sent'
    AND JSON_EXTRACT(metadata, '$.gmail_message_id') = gm.gmail_message_id
)
ON DUPLICATE KEY UPDATE id=id;

-- ============================================
-- Verification Queries (Run after migration)
-- ============================================

-- Check recruiter count
-- SELECT COUNT(*) as recruiter_count FROM recruiters;

-- Check outreach_recruiters links
-- SELECT COUNT(*) as outreach_recruiter_count FROM outreach_recruiters;

-- Check gmail_threads migration
-- SELECT COUNT(*) as thread_count FROM gmail_threads;
-- SELECT COUNT(*) as old_thread_count FROM gmail_threads_old;

-- Check gmail_messages migration
-- SELECT COUNT(*) as message_count FROM gmail_messages;
-- SELECT COUNT(*) as old_message_count FROM gmail_messages_old;

-- Check events created
-- SELECT COUNT(*) as event_count FROM outreach_events;
-- SELECT COUNT(DISTINCT event_type) as event_types FROM outreach_events;

-- ============================================
-- Optional: Clean Up Old Tables (after verification)
-- ============================================

-- Uncomment when verified all data is correctly migrated:
-- DROP TABLE IF EXISTS gmail_messages_old;
-- DROP TABLE IF EXISTS gmail_threads_old;
