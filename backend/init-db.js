const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

const initializeDatabase = async () => {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'coldreach'
    });

    // Check if old tables exist and rename them
    console.log('Checking for existing gmail tables...');
    const [tables] = await connection.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'coldreach'}' AND TABLE_NAME IN ('gmail_threads', 'gmail_messages')`
    );

    if (tables.length > 0) {
      console.log('Found old gmail tables. Renaming to preserve data...');
      try {
        await connection.execute('RENAME TABLE gmail_threads TO gmail_threads_old');
        console.log('✓ Renamed gmail_threads to gmail_threads_old');
      } catch (err) {
        if (err.code !== 'ER_NO_SUCH_TABLE') {
          console.log('Note: gmail_threads_old may already exist');
        }
      }
      try {
        await connection.execute('RENAME TABLE gmail_messages TO gmail_messages_old');
        console.log('✓ Renamed gmail_messages to gmail_messages_old');
      } catch (err) {
        if (err.code !== 'ER_NO_SUCH_TABLE') {
          console.log('Note: gmail_messages_old may already exist');
        }
      }
    } else {
      console.log('No existing gmail tables found. Starting fresh schema...');
    }

    const sqlFiles = [
      // path.join(__dirname, 'init-sql1.sql'),
      path.join(__dirname, 'migrations', 'add_outreach_versions.sql'),
      path.join(__dirname, 'migrations', 'restructure_gmail_tables.sql')
      // path.join(__dirname, 'migrations', '02_backfill_data.sql') // Run separately after schema validation
    ];

    for (const sqlPath of sqlFiles) {
      const sql = await fs.readFile(sqlPath, 'utf-8');
      const statements = sql.split(';').filter(stmt => stmt.trim());
      for (let statement of statements) {
        // Remove SQL comments from statement
        statement = statement
          .split('\n')
          .filter(line => !line.trim().startsWith('--'))
          .join('\n')
          .trim();

        if (statement && !statement.includes('RENAME TABLE')) {
          console.log(`Executing: ${statement.substring(0, 50)}...`);
          await connection.execute(statement);
        }
      }
    }

    console.log('✓ Database initialized successfully!');
  } catch (err) {
    console.error('✗ Database initialization failed:', err.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

initializeDatabase();
