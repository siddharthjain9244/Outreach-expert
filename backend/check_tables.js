const mysql = require('mysql2/promise');
require('dotenv').config();

const checkTables = async () => {
  let connection;
  try {
    console.log('Connecting to database...');
    console.log(`Host: ${process.env.DB_HOST}`);
    console.log(`Port: ${process.env.DB_PORT}`);
    console.log(`Database: ${process.env.DB_NAME}\n`);

    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'coldreach',
      waitForConnections: true,
      connectionLimit: 1,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelayMs: 0
    });

    console.log('✓ Connected to database\n');

    // Get all tables
    console.log('=== ALL TABLES IN DATABASE ===\n');
    const [tables] = await connection.query('SHOW TABLES');

    if (tables.length === 0) {
      console.log('No tables found!');
    } else {
      tables.forEach(t => {
        const tableName = Object.values(t)[0];
        console.log(`  • ${tableName}`);
      });
    }

    // Check for new tables
    console.log('\n=== NEW TABLES STATUS ===\n');
    const newTables = [
      'recruiters',
      'outreach_recruiters',
      'gmail_threads',
      'gmail_messages',
      'outreach_events',
      'outreach_versions'
    ];

    const newTableStatus = {};
    for (const table of newTables) {
      try {
        const [[count]] = await connection.query(`SELECT COUNT(*) as cnt FROM ${table}`);
        newTableStatus[table] = `✓ EXISTS (${count.cnt} rows)`;
      } catch (e) {
        newTableStatus[table] = '✗ DOES NOT EXIST';
      }
    }

    Object.entries(newTableStatus).forEach(([table, status]) => {
      console.log(`  ${status.includes('✓') ? '✓' : '✗'} ${table.padEnd(25)} ${status}`);
    });

    // Check for old tables
    console.log('\n=== OLD TABLES (Renamed) ===\n');
    const oldTables = ['gmail_threads_old', 'gmail_messages_old'];

    for (const table of oldTables) {
      try {
        const [[count]] = await connection.query(`SELECT COUNT(*) as cnt FROM ${table}`);
        console.log(`  ✓ ${table.padEnd(25)} (${count.cnt} rows)`);
      } catch (e) {
        console.log(`  ✗ ${table.padEnd(25)} (not found)`);
      }
    }

    // Check table structures
    console.log('\n=== TABLE STRUCTURES ===\n');

    console.log('recruiters:');
    try {
      const [cols] = await connection.query('DESCRIBE recruiters');
      cols.forEach(col => console.log(`    ${col.Field.padEnd(20)} ${col.Type}`));
    } catch (e) {
      console.log('    ✗ TABLE NOT FOUND');
    }

    console.log('\ngmail_threads (should have recruiter_id, NOT recipient_email):');
    try {
      const [cols] = await connection.query('DESCRIBE gmail_threads');
      const hasRecruiter = cols.some(c => c.Field === 'recruiter_id');
      const hasEmail = cols.some(c => c.Field === 'recipient_email');

      cols.forEach(col => {
        const marker = col.Field === 'recruiter_id' ? ' ← CORRECT' :
                      col.Field === 'recipient_email' ? ' ← OLD SCHEMA!' : '';
        console.log(`    ${col.Field.padEnd(20)} ${col.Type}${marker}`);
      });

      console.log(`    Status: ${hasRecruiter && !hasEmail ? '✓ CORRECT' : '✗ WRONG STRUCTURE'}`);
    } catch (e) {
      console.log('    ✗ TABLE NOT FOUND');
    }

    console.log('\ngmail_messages (should have outreach_version_id):');
    try {
      const [cols] = await connection.query('DESCRIBE gmail_messages');
      const hasVersion = cols.some(c => c.Field === 'outreach_version_id');

      cols.forEach(col => {
        const marker = col.Field === 'outreach_version_id' ? ' ← NEW' : '';
        console.log(`    ${col.Field.padEnd(20)} ${col.Type}${marker}`);
      });

      console.log(`    Status: ${hasVersion ? '✓ HAS VERSION TRACKING' : '✗ MISSING VERSION COLUMN'}`);
    } catch (e) {
      console.log('    ✗ TABLE NOT FOUND');
    }

    console.log('\noutreach_events:');
    try {
      const [cols] = await connection.query('DESCRIBE outreach_events');
      cols.forEach(col => console.log(`    ${col.Field.padEnd(20)} ${col.Type}`));
    } catch (e) {
      console.log('    ✗ TABLE NOT FOUND');
    }

    // Summary
    console.log('\n=== SUMMARY ===\n');
    const allExist = newTables.every(t => newTableStatus[t].includes('✓'));

    if (allExist) {
      console.log('✓ All new tables exist!');
      console.log('✓ Schema changes successfully applied');
    } else {
      console.log('✗ Some new tables are missing!');
      console.log('✗ Schema changes may not have been applied correctly');

      const missing = Object.entries(newTableStatus)
        .filter(([_, status]) => status.includes('✗'))
        .map(([table, _]) => table);

      console.log('\nMissing tables:');
      missing.forEach(t => console.log(`  - ${t}`));
    }

    await connection.end();
  } catch (err) {
    console.error('✗ Error:', err.message);
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
      console.error('Database connection lost');
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('Access denied - check credentials');
    } else if (err.code === 'ER_BAD_DB_ERROR') {
      console.error('Database does not exist');
    }
    process.exit(1);
  }
};

checkTables();
