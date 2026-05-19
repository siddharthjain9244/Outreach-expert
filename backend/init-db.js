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

    const sqlFiles = [
      // path.join(__dirname, 'init-sql1.sql'),
      path.join(__dirname, 'migrations', 'add_outreach_versions.sql')
    ];

    for (const sqlPath of sqlFiles) {
      const sql = await fs.readFile(sqlPath, 'utf-8');
      const statements = sql.split(';').filter(stmt => stmt.trim());
      for (const statement of statements) {
        if (statement.trim()) {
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
