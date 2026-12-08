#!/usr/bin/env bash
# Runs as the initial Compose service, without a network or database credentials.
set -euo pipefail
umask 077

server=/tls-server
client=/tls-client
current="$server/current"
stage=$(mktemp -d -- "$server/.tls.XXXXXXXX")
ca_tmp=''
cleanup() {
  rm -rf -- "$stage"
  if [[ -n $ca_tmp ]]; then rm -f -- "$ca_tmp"; fi
}
trap cleanup EXIT

if [[ ! -e $current ]]; then
  mkdir "$stage/publish"
  openssl genpkey -quiet -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$stage/ca.key"
  openssl req -new -x509 -sha256 -days 730 -config /dev/null \
    -key "$stage/ca.key" -out "$stage/publish/ca.pem" \
    -subj '/CN=Make-Me-Say MySQL CA' \
    -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign,cRLSign'
  openssl genpkey -quiet -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$stage/publish/server.key"
  openssl req -new -sha256 -config /dev/null -key "$stage/publish/server.key" \
    -out "$stage/server.csr" -subj '/CN=portfolio-mysql'
  printf '%s\n' \
    'basicConstraints=critical,CA:FALSE' \
    'keyUsage=critical,digitalSignature,keyEncipherment' \
    'extendedKeyUsage=serverAuth' \
    'subjectAltName=DNS:portfolio-mysql' > "$stage/extensions"
  openssl x509 -req -sha256 -days 730 -in "$stage/server.csr" \
    -CA "$stage/publish/ca.pem" -CAkey "$stage/ca.key" -CAcreateserial \
    -extfile "$stage/extensions" -out "$stage/publish/server.pem"
  rm -- "$stage/publish/ca.srl"
  chown mysql:mysql "$stage/publish/server.key"
  chmod 755 "$stage/publish"
  chmod 644 "$stage/publish/ca.pem" "$stage/publish/server.pem"
  mv -T -- "$stage/publish" "$current"
fi

openssl verify -purpose sslserver -verify_hostname portfolio-mysql \
  -CAfile "$current/ca.pem" "$current/server.pem"
[[ $(openssl x509 -in "$current/server.pem" -noout -pubkey) == \
   "$(openssl pkey -in "$current/server.key" -pubout)" ]] || {
  echo 'MySQL certificate and key do not match' >&2
  exit 1
}
ca_tmp=$(mktemp -- "$client/.ca.XXXXXXXX")
install -m 644 -- "$current/ca.pem" "$ca_tmp"
mv -T -- "$ca_tmp" "$client/ca.pem"
