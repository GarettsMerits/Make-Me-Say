/**
 * Shared MySQL connection settings from environment.
 * When DB_TLS_CA_FILE is set, require a DNS name host and verified TLS.
 */
import { readFileSync } from 'node:fs';
import { isIP } from 'node:net';

export type MysqlEnvConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl?: {
    ca: string;
    rejectUnauthorized: true;
    verifyIdentity: true;
  };
};

export function mysqlEnvConfig(env: NodeJS.ProcessEnv = process.env): MysqlEnvConfig {
  const host = env.DB_HOST || 'localhost';
  const caFile = env.DB_TLS_CA_FILE?.trim();
  if (caFile && isIP(host)) {
    throw new Error('Use a DNS name in DB_HOST when DB_TLS_CA_FILE is set');
  }

  return {
    host,
    port: parseInt(env.DB_PORT || '3306', 10),
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'make_me_say',
    ...(caFile
      ? {
          ssl: {
            ca: readFileSync(caFile, 'utf8'),
            rejectUnauthorized: true as const,
            verifyIdentity: true as const,
          },
        }
      : {}),
  };
}
