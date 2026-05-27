const mysql = require('mysql2/promise');
require('dotenv').config();

const backfillEvents = async () => {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'coldreach'
    });

    console.log('🔄 Starting event backfill...\n');

    // Step 1: Backfill 'generated' events from existing outreach_history records
    console.log('[STEP 1] Backfilling "generated" events from outreach_history...');
    const [outreachRecords] = await connection.query(
      `SELECT oh.id, oh.user_id, oh.created_at
       FROM outreach_history oh
       WHERE NOT EXISTS (
         SELECT 1 FROM outreach_events oe
         WHERE oe.outreach_id = oh.id AND oe.event_type = 'generated'
       )`
    );

    console.log(`Found ${outreachRecords.length} outreach records without generated events`);

    for (const record of outreachRecords) {
      await connection.query(
        `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
         VALUES (?, ?, 'generated', ?, ?)`,
        [
          record.id,
          record.user_id,
          JSON.stringify({ version_number: 1 }),
          record.created_at
        ]
      );
    }
    console.log(`✅ Backfilled ${outreachRecords.length} "generated" events\n`);

    // Step 2: Backfill 'sent' events from gmail_threads
    console.log('[STEP 2] Backfilling "sent" events from gmail_threads...');
    const [gmailThreads] = await connection.query(
      `SELECT gt.id, gt.outreach_id, gt.gmail_thread_id, gt.recipient_email, gt.sent_at,
              oh.user_id
       FROM gmail_threads gt
       JOIN outreach_history oh ON oh.id = gt.outreach_id
       WHERE NOT EXISTS (
         SELECT 1 FROM outreach_events oe
         WHERE oe.outreach_id = gt.outreach_id AND oe.event_type = 'sent'
         AND JSON_EXTRACT(oe.metadata, '$.gmail_thread_id') = gt.gmail_thread_id
       )`
    );

    console.log(`Found ${gmailThreads.length} gmail threads without sent events`);

    for (const thread of gmailThreads) {
      await connection.query(
        `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
         VALUES (?, ?, 'sent', ?, ?)`,
        [
          thread.outreach_id,
          thread.user_id,
          JSON.stringify({
            recipient_email: thread.recipient_email,
            gmail_thread_id: thread.gmail_thread_id
          }),
          thread.sent_at
        ]
      );
    }
    console.log(`✅ Backfilled ${gmailThreads.length} "sent" events\n`);

    // Step 3: Report stats
    console.log('[STEP 3] Event backfill complete!');
    const [totalEvents] = await connection.query(
      `SELECT COUNT(*) as count FROM outreach_events`
    );
    console.log(`📊 Total events in database: ${totalEvents[0].count}`);

    const [eventTypes] = await connection.query(
      `SELECT event_type, COUNT(*) as count
       FROM outreach_events
       GROUP BY event_type
       ORDER BY count DESC`
    );

    console.log('\n📈 Event breakdown:');
    eventTypes.forEach(et => {
      console.log(`   ${et.event_type}: ${et.count}`);
    });

    console.log('\n✅ Backfill completed successfully!');
  } catch (err) {
    console.error('❌ Backfill failed:', err.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

backfillEvents();
