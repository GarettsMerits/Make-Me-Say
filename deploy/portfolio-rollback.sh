#!/usr/bin/env bash
# Capture and restore a running Make-Me-Say project's pre-TLS Compose release.
set -euo pipefail
umask 077

if (( $# != 6 )); then
  echo "Usage: $0 {capture|restore|forget} PROJECT PROJECT_DIR ENV_FILE BASE_COMPOSE RECEIPT_DIR" >&2
  exit 2
fi

action=$1 project=$2 project_dir=$3 env_file=$4 base_file=$5 receipt=$6
services=(portfolio-mysql portfolio-backend portfolio-web)
fail() { echo "$*" >&2; exit 1; }
[[ $project =~ ^[a-z0-9][a-z0-9_-]*$ ]] || fail 'Invalid Compose project name.'

python=python3
if [[ -n ${MSYSTEM:-} ]]; then python=python; fi
compose=(docker compose --project-name "$project" --project-directory "$project_dir"
         --env-file "$env_file" --file "$base_file")
daemon=$(docker info --format '{{.ID}}')
[[ -n $daemon ]] || fail 'Cannot identify the Docker daemon.'

model_digest() {
  # Render only into the hash process; the resolved model contains secrets.
  local digest
  digest=$("${compose[@]}" config --format json 2>/dev/null | sha256sum) ||
    fail 'Cannot render the original Compose model; check its inputs.'
  printf '%s\n' "${digest%% *}"
}

model_details() {
  # Only emit non-secret storage and healthcheck metadata from the model.
  "${compose[@]}" config --format json 2>/dev/null | "$python" -c '
import json, sys
sys.stdout.reconfigure(newline="\n")
model = json.load(sys.stdin)
services = model["services"]
mount, = [v for v in services["portfolio-mysql"]["volumes"] if v["target"] == "/var/lib/mysql"]
kind = mount["type"]
if kind == "volume":
    source = model["volumes"][mount["source"]]["name"]
elif kind == "bind":
    source = mount["source"]
else:
    raise ValueError("Unsupported MySQL storage type")
if not source or any(c in source for c in "\t\r\n"):
    raise ValueError("Unsupported MySQL storage name")
print(f"{kind}\t{source}")
test = services["portfolio-web"].get("healthcheck", {}).get("test")
print("legacy" if test in (
    ["CMD", "wget", "-qO-", "http://localhost/"],
    ["CMD-SHELL", "wget -qO- http://localhost/ >/dev/null 2>&1 || exit 1"],
) else "unchanged")
' 2>/dev/null
}

storage_digest() {
  local kind=$1 source=$2 identity digest
  case "$kind" in
    volume)
      identity=$(docker volume inspect --format '{{.CreatedAt}} {{.Driver}}' "$source" 2>/dev/null) ||
        fail 'Original Docker volume is not available.'
      ;;
    bind)
      [[ -d $source && -s $source/auto.cnf ]] ||
        fail 'Original MySQL bind directory or instance marker is not available on this host.'
      identity=$(sha256sum < "$source/auto.cnf") || return
      identity="$(stat -Lc '%i' -- "$source") $identity" || return
      ;;
    *) fail 'Unsupported MySQL storage type.' ;;
  esac
  digest=$(printf '%s\n' "$kind" "$source" "$identity" | sha256sum)
  printf '%s\n' "${digest%% *}"
}

get_model_details() {
  local details
  details=$(model_details) || fail 'Cannot identify the MySQL storage in the original Compose model.'
  mount=${details%$'\n'*}
  health=${details##*$'\n'}
  IFS=$'\t' read -r mount_type mount_source <<< "$mount"
}

if [[ $action == capture ]]; then
  [[ ! -e $receipt && ! -L $receipt ]] || fail 'Use an unused receipt directory.'
  digest=$(model_digest)
  declared=$("${compose[@]}" config --services 2>/dev/null | LC_ALL=C sort)
  [[ $declared == $'portfolio-backend\nportfolio-mysql\nportfolio-web' ]] ||
    fail 'Capture expects the three-service portfolio model without overrides.'
  get_model_details
  image_ids=()
  for service in "${services[@]}"; do
    container=$("${compose[@]}" ps --status running --quiet "$service" 2>/dev/null)
    [[ $container =~ ^[a-f0-9]{12,64}$ ]] ||
      fail "Expected one running $service container."
    expected=$("${compose[@]}" config --hash="$service" 2>/dev/null)
    actual=$(docker inspect --format '{{index .Config.Labels "com.docker.compose.config-hash"}}' "$container")
    [[ $expected == "$service $actual" && $actual =~ ^[a-f0-9]{64}$ ]] ||
      fail "The supplied Compose model does not match the running $service container."
    if [[ $service == portfolio-mysql ]]; then
      live_mount=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/var/lib/mysql"}}{{.Type}}{{"\t"}}{{if eq .Type "volume"}}{{.Name}}{{else}}{{.Source}}{{end}}{{end}}{{end}}' "$container")
      [[ $live_mount == "$mount" ]] || fail 'The supplied MySQL storage does not match the running container.'
    fi
    runtime_image=$(docker inspect --format '{{.Image}}' "$container")
    id=$(docker image inspect --format '{{.Id}}' -- "$runtime_image")
    [[ $id =~ ^sha256:[a-f0-9]{64}$ ]] || fail "Could not identify the $service image."
    image_ids+=("$id")
  done
  storage=$(storage_digest "$mount_type" "$mount_source")
  nonce=$(od -An -N12 -tx1 /dev/urandom | tr -d '[:space:]')
  mkdir -m 700 -- "$receipt"
  pins=()
  capture_cleanup() {
    local status=$?
    if (( status != 0 )); then
      for tag in "${pins[@]}"; do docker image rm "$tag" >/dev/null 2>&1 || true; done
      rm -f -- "$receipt/manifest" "$receipt/manifest.tmp" "$receipt/images.tar"
      rmdir -- "$receipt"
    fi
  }
  trap capture_cleanup EXIT
  {
    printf '%s\n' "$daemon" "$project" "$digest" "$nonce" "$storage"
    for i in "${!services[@]}"; do
      tag="toybox-portfolio-rollback/${services[i]}:$nonce"
      docker image tag "${image_ids[i]}" "$tag"
      pins+=("$tag")
      printf '%s\n' "${image_ids[i]}"
    done
  } > "$receipt/manifest.tmp"
  docker image save "${pins[@]}" > "$receipt/images.tar"
  mv -- "$receipt/manifest.tmp" "$receipt/manifest"
  trap - EXIT
  echo "Retained original project images in $receipt"
  exit 0
fi

[[ $action == restore || $action == forget ]] || fail 'Unknown rollback operation.'
[[ -d $receipt && ! -L $receipt && -O $receipt &&
   -f $receipt/manifest && ! -L $receipt/manifest ]] || fail 'Missing or unsafe rollback receipt.'
mapfile -t record < "$receipt/manifest"
[[ ${#record[@]} == 8 && ${record[0]} == "$daemon" && ${record[1]} == "$project" &&
   ${record[2]} =~ ^[a-f0-9]{64}$ && ${record[3]} =~ ^[a-f0-9]{24}$ &&
   ${record[4]} =~ ^[a-f0-9]{64}$ ]] ||
  fail 'The receipt does not match this Docker daemon and project.'

pins=()
existing=()
check_pins() {
  local i tag tags id
  pins=()
  existing=()
  for i in "${!services[@]}"; do
    tag="toybox-portfolio-rollback/${services[i]}:${record[3]}"
    pins+=("$tag")
    tags=$(docker image ls --format '{{.Repository}}:{{.Tag}}' "$tag")
    [[ $tags == "$tag" ]] || continue
    id=$(docker image inspect --format '{{.Id}}' "$tag")
    [[ $id == "${record[i+5]}" && $id =~ ^sha256:[a-f0-9]{64}$ ]] ||
      fail "The retained image changed for ${services[i]}."
    existing+=("$tag")
  done
}

if [[ $action == forget ]]; then
  check_pins
  if (( ${#existing[@]} )); then docker image rm "${existing[@]}" >/dev/null; fi
  rm -f -- "$receipt/images.tar"
  rm -- "$receipt/manifest"
  rmdir -- "$receipt"
  exit 0
fi

[[ $(model_digest) == "${record[2]}" ]] ||
  fail 'Original Compose inputs changed; restore them before rolling back.'
get_model_details
storage=$(storage_digest "$mount_type" "$mount_source")
[[ $storage == "${record[4]}" ]] || fail 'Original MySQL storage has changed; refusing rollback.'
check_pins
if (( ${#existing[@]} != ${#pins[@]} )); then
  [[ -f $receipt/images.tar && ! -L $receipt/images.tar ]] || fail 'Missing retained image archive.'
  docker image load < "$receipt/images.tar" >/dev/null
  check_pins
  (( ${#existing[@]} == ${#pins[@]} )) || fail 'The image archive is incomplete.'
fi
override=$(mktemp "$receipt/.override.XXXXXXXX")
trap 'rm -f -- "$override"' EXIT
{
  printf 'services:\n'
  for i in "${!services[@]}"; do
    printf '  %s:\n    image: %s\n' "${services[i]}" "${pins[i]}"
  done
  # Older hosting releases used localhost, which resolves to ::1 first in
  # the nginx image even though the app only listens on IPv4 in those builds.
  if [[ $health == legacy ]]; then
    printf '    healthcheck:\n      test: ["CMD", "wget", "-qO-", "http://127.0.0.1/"]\n'
    echo 'Using the IPv4 web probe for the legacy release.' >&2
  fi
} > "$override"
COMPOSE_REMOVE_ORPHANS=false "${compose[@]}" --file "$override" up --detach --no-build --pull never --wait --wait-timeout 180 "${services[@]}"
echo 'Original images restored against the verified database storage; verify the public app separately.'
