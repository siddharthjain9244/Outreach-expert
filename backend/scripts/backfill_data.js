const pool = require('../config/db');

/**
 * Phase 2: Data Migration Script
 * Backfill new CRM tables from old schema
 *
 * Usage: node scripts/backfill_data.js
 */

const backfillData = async () => {
  let connection;
  try {
    connection = await pool.getConnection();

    console.log('\n=== Phase 2: Data Migration ===\n');

    // Step 1: Create recruiters from old data
    console.log('Step 1: Creating recruiters from gmail_threads_old...');
    const recruiterQuery = `
      INSERT INTO recruiters (user_id, company_id, name, email, created_at)
      SELECT DISTINCT
        oh.user_id,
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
      AND gto.recipient_email NOT LIKE '%siddharthpla%'
    `;
    await connection.query(recruiterQuery);
    const [[recruiterCount]] = await connection.query(
      'SELECT COUNT(*) as count FROM recruiters'
    );
    console.log(`✓ Recruiters created/updated: ${recruiterCount.count}`);

    // Step 2: Create outreach_recruiters links
    console.log('\nStep 2: Linking outreaches to recruiters...');
    const linkQuery = `
      INSERT INTO outreach_recruiters (outreach_id, recruiter_id, user_id, created_at)
      SELECT DISTINCT
        gto.outreach_id,
        r.id,
        oh.user_id,
        NOW()
      FROM gmail_threads_old gto
      JOIN outreach_history oh ON oh.id = gto.outreach_id
      JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = oh.user_id
      WHERE NOT EXISTS (
        SELECT 1 FROM outreach_recruiters
        WHERE outreach_id = gto.outreach_id AND recruiter_id = r.id
      );
    `;
    await connection.query(linkQuery);
    const [[linkCount]] = await connection.query(
      'SELECT COUNT(*) as count FROM outreach_recruiters'
    );
    console.log(`✓ Outreach-recruiter links created: ${linkCount.count}`);

    // Step 3: Migrate gmail_threads with recruiter_id
    // Note: INSERT IGNORE skips duplicate (outreach_id, recruiter_id) pairs
    console.log('\nStep 3: Migrating gmail threads...');
    const threadQuery = `
      INSERT IGNORE INTO gmail_threads (user_id, outreach_id, recruiter_id, gmail_thread_id, created_at)
      SELECT
        oh.user_id,
        gto.outreach_id,
        r.id as recruiter_id,
        gto.gmail_thread_id,
        gto.created_at
      FROM gmail_threads_old gto
      JOIN outreach_history oh ON oh.id = gto.outreach_id
      JOIN recruiters r ON r.email = gto.recipient_email AND r.user_id = oh.user_id
      WHERE gto.recipient_email NOT LIKE '%siddharthpla%'
    `;
    await connection.query(threadQuery);
    const [[threadCount]] = await connection.query(
      'SELECT COUNT(*) as count FROM gmail_threads'
    );
    console.log(`✓ Gmail threads migrated: ${threadCount.count}`);

    // Step 4: Migrate gmail_messages from gmail_threads_old (since message data is stored there)
    console.log('\nStep 4: Migrating gmail messages from gmail_threads_old...');
    const messageQuery = `
      INSERT INTO gmail_messages (gmail_thread_id, gmail_message_id, direction, subject, body, sent_at, created_at)
      SELECT
        gt.id,
        gto.gmail_message_id,
        'outgoing' as direction,
        '' as subject,
        '' as body,
        gto.sent_at,
        gto.created_at
      FROM gmail_threads_old gto
      JOIN gmail_threads gt ON gt.gmail_thread_id = gto.gmail_thread_id
      WHERE NOT EXISTS (
        SELECT 1 FROM gmail_messages
        WHERE gmail_message_id = gto.gmail_message_id
      )
    `;
    await connection.query(messageQuery);
    const [[messageCount]] = await connection.query(
      'SELECT COUNT(*) as count FROM gmail_messages'
    );
    console.log(`✓ Gmail messages migrated: ${messageCount.count}`);

    // Step 5: Create initial outreach events (generated)
    console.log('\nStep 5: Creating outreach generation events...');
    const generatedEventQuery = `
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
    `;
    await connection.query(generatedEventQuery);
    const [[generatedEventCount]] = await connection.query(
      `SELECT COUNT(*) as count FROM outreach_events WHERE event_type = 'generated'`
    );
    console.log(`✓ Generation events created: ${generatedEventCount.count}`);

    // Step 6: Create sent events from gmail messages
    console.log('\nStep 6: Creating email sent events...');
    const sentEventQuery = `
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
    `;
    await connection.query(sentEventQuery);
    const [[sentEventCount]] = await connection.query(
      `SELECT COUNT(*) as count FROM outreach_events WHERE event_type = 'sent'`
    );
    console.log(`✓ Email sent events created: ${sentEventCount.count}`);

    // Verification
    console.log('\n=== Verification ===\n');
    const [[totalRecruiters]] = await connection.query('SELECT COUNT(*) as count FROM recruiters');
    const [[totalLinks]] = await connection.query('SELECT COUNT(*) as count FROM outreach_recruiters');
    const [[totalThreads]] = await connection.query('SELECT COUNT(*) as count FROM gmail_threads');
    const [[totalMessages]] = await connection.query('SELECT COUNT(*) as count FROM gmail_messages');
    const [[totalEvents]] = await connection.query('SELECT COUNT(*) as count FROM outreach_events');

    console.log(`Total Recruiters: ${totalRecruiters.count}`);
    console.log(`Total Outreach-Recruiter Links: ${totalLinks.count}`);
    console.log(`Total Gmail Threads: ${totalThreads.count}`);
    console.log(`Total Gmail Messages: ${totalMessages.count}`);
    console.log(`Total Outreach Events: ${totalEvents.count}`);

    // Event type breakdown
    const [eventTypes] = await connection.query(
      'SELECT event_type, COUNT(*) as count FROM outreach_events GROUP BY event_type'
    );
    console.log('\nEvent Types:');
    eventTypes.forEach(et => {
      console.log(`  ${et.event_type}: ${et.count}`);
    });

    console.log('\n✓ Data migration completed successfully!');
    console.log('\nNext Steps:');
    console.log('1. Verify all data in UI');
    console.log('2. Run: node scripts/cleanup_old_tables.js (when ready to remove old tables)');

  } catch (err) {
    console.error('\n✗ Data migration failed:', err.message);
    console.error(err);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

backfillData();
