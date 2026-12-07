/**
 * MySQL database connection module.
 * Creates and exports a connection pool for efficient database access.
 */
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { readFileSync } from 'node:fs';
import { isIP } from 'node:net';

dotenv.config();

const host = process.env.DB_HOST || 'localhost';
const caFile = process.env.DB_TLS_CA_FILE?.trim();
if (caFile && isIP(host)) {
  throw new Error('Use a DNS name in DB_HOST when DB_TLS_CA_FILE is set');
}

/**
 * MySQL connection pool configuration
 * Using a pool is more efficient than creating connections per query
 */
const pool = mysql.createPool({
  host,
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'make_me_say',
  ...(caFile ? {
    ssl: { ca: readFileSync(caFile, 'utf8'), rejectUnauthorized: true, verifyIdentity: true },
  } : {}),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 30000
});

/**
 * Test database connection on module load
 */
pool.getConnection()
  .then(connection => {
    console.log('✅ MySQL database connected successfully');
    connection.release();
  })
  .catch(err => {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('Please ensure MySQL is running and credentials are correct in .env file');
  });

export default pool;
