import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { mysqlEnvConfig } from './mysqlEnv.js';

describe('mysqlEnvConfig', () => {
  it('builds a plain config without TLS', () => {
    const config = mysqlEnvConfig({
      DB_HOST: 'localhost',
      DB_PORT: '3307',
      DB_USER: 'app',
      DB_PASSWORD: 'secret',
      DB_NAME: 'game',
    });
    assert.equal(config.host, 'localhost');
    assert.equal(config.port, 3307);
    assert.equal(config.user, 'app');
    assert.equal(config.password, 'secret');
    assert.equal(config.database, 'game');
    assert.equal(config.ssl, undefined);
  });

  it('requires a DNS name when a CA file is configured', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'mms-mysql-env-'));
    const ca = path.join(dir, 'ca.pem');
    writeFileSync(ca, '-----BEGIN CERTIFICATE-----\nfixture\n-----END CERTIFICATE-----\n');
    try {
      assert.throws(
        () => mysqlEnvConfig({ DB_HOST: '127.0.0.1', DB_TLS_CA_FILE: ca }),
        /DNS name/,
      );
      const config = mysqlEnvConfig({
        DB_HOST: 'mysql.internal',
        DB_TLS_CA_FILE: ca,
        DB_NAME: 'make_me_say',
      });
      assert.equal(config.host, 'mysql.internal');
      assert.ok(config.ssl);
      assert.equal(config.ssl?.rejectUnauthorized, true);
      assert.equal(config.ssl?.verifyIdentity, true);
      assert.match(config.ssl?.ca || '', /BEGIN CERTIFICATE/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
