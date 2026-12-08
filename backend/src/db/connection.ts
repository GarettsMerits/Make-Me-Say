/**
 * MySQL database connection module.
 * Creates and exports a connection pool for efficient database access.
 */
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { mysqlEnvConfig } from './mysqlEnv.js';

dotenv.config();

/**
 * MySQL connection pool configuration
 * Using a pool is more efficient than creating connections per query
 */
const pool = mysql.createPool({
  ...mysqlEnvConfig(),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 30000
});

// Startup owns the database readiness check. Importing the pool should not
// start an independent connection that races a caller's query or shutdown.
export default pool;
