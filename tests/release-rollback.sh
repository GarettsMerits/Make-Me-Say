#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root"
project="mms-rollback-$(date +%s)-${BASHPID}"
work=$(mktemp -d)
if command -v cygpath >/dev/null 2>&1; then
  for_export() { cygpath -m "$1"; }
else
  for_export() { realpath "$1"; }
fi

export MMS_RELEASE_REPO
MMS_RELEASE_REPO=$(for_export "$root")
mkdir "$work/baseline"
touch "$work/empty.env"
base_file="$root/tests/release-smoke.compose.yml"
base=(docker compose --project-name "$project" --project-directory "$root/tests"
      --env-file "$work/empty.env" -f "$base_file")
tls=("${base[@]}" -f "$root/deploy/mysql-tls.compose.yml")
candidate=("${tls[@]}" -f "$work/candidate-mysql.yml")
rollback=(bash "$root/deploy/portfolio-rollback.sh")

baseline_ref=c7220b5811d3ec2cdda4286849490726422a50d5

export MMS_SMOKE_BUILD_CONTEXT
old_context=$(for_export "$work/baseline")
new_context=$(for_export "$root")
MMS_SMOKE_BUILD_CONTEXT=$old_context
base_args=("$project" "$root/tests" "$work/empty.env" "$base_file" "$work/receipt")

cleanup() {
  local status=$?
  if (( status != 0 )); then "${tls[@]}" logs --tail 40 >&2 || true; fi
  if [[ ${torn_down:-no} != yes ]]; then "${tls[@]}" down --volumes --remove-orphans >&2 || true; fi
  if [[ -d $work/receipt ]]; then "${rollback[@]}" forget "${base_args[@]}" >&2 || true; fi
  docker image rm "$project-portfolio-backend" "$project-portfolio-web" "$project-mysql-candidate" >&2 || true
  rm -rf -- "$work"
}
trap cleanup EXIT
git -C "${MMS_BASELINE_REPOSITORY:-$root}" archive "$baseline_ref" | tar -xf - -C "$work/baseline"

image_ids() {
  local service
  for service in portfolio-mysql portfolio-backend portfolio-web; do
    docker inspect --format '{{.Image}}' "$("${base[@]}" ps -q "$service")"
  done
}

check_state() {
  "${base[@]}" exec -T -e ROLLBACK_PHASE="$1" portfolio-backend node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import pool from './dist/db/connection.js';

try {
  const phase = process.env.ROLLBACK_PHASE;
  if (phase === 'baseline') {
    await pool.query('CREATE TABLE rollback_fixture (score INT NOT NULL)');
    await pool.query('INSERT INTO rollback_fixture VALUES (42)');
  }
  const [rows] = await pool.query('SELECT score FROM rollback_fixture');
  assert.deepEqual(rows.map(({ score }) => score), [42]);
  const [[transport]] = await pool.query('SELECT @@require_secure_transport AS required');
  assert.equal(transport.required, phase === 'candidate' ? 1 : 0);
  for (const [path, status] of [['/', 200], ['/api/auth/me', 401]]) {
    const response = await fetch(`http://portfolio-web${path}`, { signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, status);
  }
} finally {
  await pool.end();
}
JS
}

"${base[@]}" up -d --build --wait --wait-timeout 180
check_state baseline
old_images=$(image_ids)
sed '/^  smoke-mysql:$/a\    name: wrong-rollback-database' "$base_file" > "$work/wrong-storage.yml"
if output=$("${rollback[@]}" capture "$project" "$root/tests" "$work/empty.env" "$work/wrong-storage.yml" "$work/wrong-receipt" 2>&1) ||
   [[ $output != *'supplied MySQL storage does not match'* ]]; then
  echo "Capture did not reject a different volume name: $output" >&2
  exit 1
fi
"${rollback[@]}" capture "${base_args[@]}"

MMS_SMOKE_BUILD_CONTEXT=$new_context
docker build --tag "$project-mysql-candidate" - <<'DOCKERFILE'
FROM mysql:8.0
LABEL org.toybox.fixture="distinct candidate MySQL image"
DOCKERFILE
printf 'services:\n  portfolio-mysql:\n    image: %s-mysql-candidate\n' "$project" > "$work/candidate-mysql.yml"
"${candidate[@]}" up -d --build --wait --wait-timeout 180
check_state candidate
new_images=$(image_ids)
[[ ${new_images%%$'\n'*} != "${old_images%%$'\n'*}" ]]
healthy_web=$("${candidate[@]}" ps -q portfolio-web)
initializer=$("${candidate[@]}" ps -a -q portfolio-mysql-tls)
[[ -n $initializer ]]

cat > "$work/unhealthy.yml" <<'YAML'
services:
  portfolio-web:
    healthcheck:
      test: ["CMD", "false"]
      interval: 1s
      retries: 1
      start_period: 0s
YAML
if "${candidate[@]}" -f "$work/unhealthy.yml" up -d --no-build --wait --wait-timeout 15 portfolio-web; then
  echo 'The deliberately unhealthy candidate passed release checks' >&2
  exit 1
fi
failed_web=$("${candidate[@]}" ps -q portfolio-web)
[[ -n $failed_web && $failed_web != "$healthy_web" ]]
[[ $(docker inspect --format '{{.State.Health.Status}}' "$failed_web") == unhealthy ]]

if "${rollback[@]}" restore "${base_args[@]}"; then
  echo 'Rollback accepted changed baseline Compose inputs' >&2
  exit 1
fi
MMS_SMOKE_BUILD_CONTEXT=$old_context
mapfile -t record < "$work/receipt/manifest"
mysql_pin="toybox-portfolio-rollback/portfolio-mysql:${record[3]}"
docker image rm "$mysql_pin"
COMPOSE_REMOVE_ORPHANS=true "${rollback[@]}" restore "${base_args[@]}"
[[ $(docker image inspect --format '{{.Id}}' "$mysql_pin") == "${old_images%%$'\n'*}" ]]
docker inspect --format '{{.Id}}' "$initializer" >/dev/null
[[ $(image_ids) == "$old_images" ]]
check_state restored
"${tls[@]}" down --volumes --remove-orphans
torn_down=yes
docker image rm "$mysql_pin"
"${rollback[@]}" forget "${base_args[@]}"
[[ ! -e $work/receipt ]]
echo 'PASS: rollback restored all original images and database transport while keeping the saved row'
