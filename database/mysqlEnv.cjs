const { readFileSync } = require('node:fs');
const { isIP } = require('node:net');

function mysqlEnvConfig(env = process.env) {
  const host = env.DB_HOST || 'localhost';
  const caFile = env.DB_TLS_CA_FILE && String(env.DB_TLS_CA_FILE).trim();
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
            rejectUnauthorized: true,
            verifyIdentity: true,
          },
        }
      : {}),
  };
}

module.exports = { mysqlEnvConfig };
