#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
# A new project for each run. No host ports, external networks or host volumes.
project="mms-release-smoke-$(date +%s)-${BASHPID}"
# Git Bash path conversion does not apply to environment variables the same
# way it applies to command arguments.
if command -v cygpath >/dev/null 2>&1; then
  export MMS_RELEASE_REPO="$(cygpath -m "$root")"
else
  export MMS_RELEASE_REPO="$root"
fi
compose=(docker compose --project-name "$project"
         --file "$root/tests/release-smoke.compose.yml" --file "$root/deploy/mysql-tls.compose.yml")
cleanup() {
  local status=$?
  if (( status != 0 )); then
    "${compose[@]}" logs --no-color --tail 60 >&2 || true
  fi
  "${compose[@]}" down --volumes --rmi local --remove-orphans >&2 || true
}
trap cleanup EXIT

check_stack() {
  "${compose[@]}" exec -T -e SMOKE_PHASE="$1" portfolio-backend node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import pool from './dist/db/connection.js';

try {
  for (const [path, status] of [
    ['/', 200], ['/api/auth/me', 401], ['/api/target-word', 401], ['/api/leaderboard?difficulty=easy', 401],
  ]) {
    const res = await fetch(`http://portfolio-web${path}`, {
      redirect: 'manual', signal: AbortSignal.timeout(10000),
    });
    assert.equal(res.status, status, path);
    if (path === '/') assert.match(await res.text(), /<div id="root">/);
    if (status === 401) assert.match(res.headers.get('content-type'), /application\/json/);
  }
  const [[cipher]] = await pool.query("SHOW SESSION STATUS LIKE 'Ssl_cipher'");
  assert.ok(cipher.Value, 'MySQL connection must be encrypted');
  const [[transport]] = await pool.query('SELECT @@require_secure_transport AS required');
  assert.equal(transport.required, 1, 'MySQL must require a secure transport');
  const [[words]] = await pool.query('SELECT COUNT(*) AS n FROM target_words WHERE is_active = TRUE');
  assert.ok(words.n > 0, 'Fresh MySQL initializes the target words');
  if (process.env.SMOKE_PHASE === 'fresh') {
    await pool.query('CREATE TABLE release_fixture (id INT PRIMARY KEY)');
    await pool.query('INSERT INTO release_fixture VALUES (1)');
  } else {
    const [rows] = await pool.query('SELECT id FROM release_fixture');
    assert.deepEqual(rows.map(({ id }) => id), [1], 'Existing MySQL data survives a recreate');
  }
} finally {
  await pool.end();
}
console.log(`PASS (${process.env.SMOKE_PHASE}): hosted page, protected APIs, MySQL data and TLS`);
JS
}

"${compose[@]}" up --detach --build --wait --wait-timeout 180
check_stack fresh
"${compose[@]}" exec -T -e DB_HOST=portfolio-mysql-wrong-name portfolio-backend node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import pool from './dist/db/connection.js';

try {
  await assert.rejects(pool.query('SELECT 1'), /does not match certificate's altnames/);
} finally {
  await pool.end();
}
console.log('PASS: rejects a MySQL certificate for the wrong DNS name');
JS
ca_digest() {
  "${compose[@]}" exec -T portfolio-backend sh -c 'sha256sum /mysql-ca/ca.pem'
}
ca_before=$(ca_digest)
"${compose[@]}" up --detach --force-recreate --wait --wait-timeout 180
ca_after=$(ca_digest)
[[ $ca_before == "$ca_after" ]]
check_stack recreated
