const pool = require('../config/db');

/**
 * Cleanup Old Tables Script
 * Removes old schema tables after successful migration
 *
 * Usage: node scripts/cleanup_old_tables.js
 * CAUTION: This permanently deletes the old tables. Ensure backups exist.
 */

const cleanupOldTables = async () => {
  let connection;
  try {
    connection = await pool.getConnection();

    console.log('\n=== Cleanup Old Tables ===\n');
    console.log('⚠️  WARNING: This will permanently delete old schema tables.');
    console.log('Ensure you have verified all data is correctly migrated.\n');

    // Verification queries before cleanup
    console.log('Verification Before Cleanup:');
    const [[oldThreads]] = await connection.query('SELECT COUNT(*) as count FROM gmail_threads_old');
    const [[oldMessages]] = await connection.query('SELECT COUNT(*) as count FROM gmail_messages_old');
    const [[newThreads]] = await connection.query('SELECT COUNT(*) as count FROM gmail_threads');
    const [[newMessages]] = await connection.query('SELECT COUNT(*) as count FROM gmail_messages');

    console.log(`Old gmail_threads records: ${oldThreads.count}`);
    console.log(`New gmail_threads records: ${newThreads.count}`);
    console.log(`Old gmail_messages records: ${oldMessages.count}`);
    console.log(`New gmail_messages records: ${newMessages.count}`);

    // Verify counts match
    if (oldThreads.count === newThreads.count && oldMessages.count === newMessages.count) {
      console.log('\n✓ Record counts match. Safe to proceed.\n');

      // Drop old tables
      console.log('Dropping old tables...');
      await connection.query('DROP TABLE IF EXISTS gmail_messages_old');
      console.log('✓ Dropped gmail_messages_old');

      await connection.query('DROP TABLE IF EXISTS gmail_threads_old');
      console.log('✓ Dropped gmail_threads_old');

      console.log('\n✓ Old tables cleanup completed successfully!');
    } else {
      console.error(
        '\n✗ Record counts do not match. Migration may be incomplete.'
      );
      console.error(
        `Old: ${oldThreads.count}/${oldMessages.count}, New: ${newThreads.count}/${newMessages.count}`
      );
      console.error('Aborting cleanup. Please verify migration before retrying.\n');
      process.exit(1);
    }

  } catch (err) {
    console.error('\n✗ Cleanup failed:', err.message);
    console.error(err);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

cleanupOldTables();
