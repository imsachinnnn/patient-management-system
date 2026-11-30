const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

// Simple .env reader to avoid external dependency issues
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf-8');
  content.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  });
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'patient_management',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 5000,
});

async function checkConnection() {
  console.log('\n========================================');
  console.log('   Testing PostgreSQL Connection');
  console.log('========================================');
  console.log(`Host:     ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}`);
  console.log(`User:     ${process.env.DB_USERNAME || 'postgres'}`);
  console.log(`Database: ${process.env.DB_NAME || 'patient_management'}\n`);

  try {
    const client = await pool.connect();
    const res = await client.query('SELECT version(), current_database(), current_user;');
    console.log('✅ SUCCESS: Successfully connected to PostgreSQL!');
    console.log(`Connected to Database: "${res.rows[0].current_database}" as User: "${res.rows[0].current_user}"`);
    console.log(`PostgreSQL Version:    ${res.rows[0].version.split(',')[0]}\n`);

    // Check existing tables
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    if (tablesRes.rows.length > 0) {
      console.log('Existing tables in database:');
      tablesRes.rows.forEach((row) => console.log(`  ✓ ${row.table_name}`));
    } else {
      console.log('ℹ️  No tables found yet. TypeORM will automatically create them on backend startup (since DB_SYNCHRONIZE=true).');
    }

    client.release();
    await pool.end();
    console.log('========================================\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ CONNECTION FAILED:\n');
    if (err.code === '28P01') {
      console.error('Reason: Password authentication failed.');
      console.error('Action: Update DB_PASSWORD in backend/.env to match your PostgreSQL password.');
    } else if (err.code === '3D000') {
      console.error(`Reason: Database "${process.env.DB_NAME || 'patient_management'}" does not exist.`);
      console.error('Action: In pgAdmin, right-click Databases -> Create -> Database -> name it "patient_management".');
    } else if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      console.error('Reason: Connection refused on port 5432.');
      console.error('Action: Ensure the PostgreSQL service is running in Windows Services (Win + R -> services.msc -> start postgresql-x64-18).');
    } else {
      console.error(`Error (${err.code || 'UNKNOWN'}):`, err.message);
    }
    console.log('========================================\n');
    await pool.end();
    process.exit(1);
  }
}

checkConnection();
