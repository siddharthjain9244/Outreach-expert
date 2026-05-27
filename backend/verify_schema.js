const mysql = require('mysql2/promise');
require('dotenv').config();

const verifySchema = async () => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'coldreach'
    });

    console.log('\n=== ALL TABLES ===\n');
    const [tables] = await connection.query('SHOW TABLES');
    tables.forEach(t => {
      const tableName = Object.values(t)[0];
      console.log('  ' + tableName);
    });

    console.log('\n=== NEW TABLES CHECK ===\n');
    const newTables = ['recruiters', 'outreach_recruiters', 'gmail_threads', 'gmail_messages', 'outreach_events', 'outreach_versions'];
    for (const table of newTables) {
      try {
        const [result] = await connection.query(`DESCRIBE ${table}`);
        console.log(`✓ ${table} (${result.length} columns)`);
      } catch (e) {
        console.log(`✗ ${table} NOT FOUND`);
      }
    }

    console.log('\n=== OLD TABLES CHECK (Should be renamed) ===\n');
    const oldTables = ['gmail_threads_old', 'gmail_messages_old'];
    for (const table of oldTables) {
      try {
        const [[count]] = await connection.query(`SELECT COUNT(*) as cnt FROM ${table}`);
        console.log(`✓ ${table} (${count.cnt} rows)`);
      } catch (e) {
        console.log(`✓ ${table} (doesn't exist - first run)`);
      }
    }

    console.log('\n=== VERIFY KEY TABLE STRUCTURES ===\n');

    console.log('recruiters table:');
    const [recruiterCols] = await connection.query('DESCRIBE recruiters');
    recruiterCols.forEach(col => {
      console.log(`  ${col.Field} (${col.Type})`);
    });

    console.log('\ngmail_threads table (NEW - should have recruiter_id, NOT recipient_email):');
    const [threadCols] = await connection.query('DESCRIBE gmail_threads');
    threadCols.forEach(col => {
      console.log(`  ${col.Field} (${col.Type})`);
    });

    console.log('\ngmail_messages table (NEW - should have outreach_version_id):');
    const [messageCols] = await connection.query('DESCRIBE gmail_messages');
    messageCols.forEach(col => {
      console.log(`  ${col.Field} (${col.Type})`);
    });

    console.log('\noutreach_events table:');
    const [eventCols] = await connection.query('DESCRIBE outreach_events');
    eventCols.forEach(col => {
      console.log(`  ${col.Field} (${col.Type})`);
    });

    console.log('\n✓ Schema verification complete!\n');
    await connection.end();
  } catch (err) {
    console.error('✗ Error:', err.message);
    process.exit(1);
  }
};

verifySchema();
