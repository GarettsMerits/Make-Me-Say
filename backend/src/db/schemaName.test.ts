import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

describe('schema database name', () => {
  it('creates make_me_say', () => {
    const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../database/schema.mysql');
    const sql = readFileSync(schemaPath, 'utf8');
    assert.match(sql, /CREATE DATABASE IF NOT EXISTS make_me_say/);
    assert.match(sql, /USE make_me_say/);
    assert.equal(sql.includes('dont_make_me_say'), false);
  });
});
