#!/usr/bin/env bash

set -euo pipefail

# Generate a 32-byte hexadecimal value suitable for passwords and JWT secrets.
generate_secret() {
  openssl rand -hex 32
}

# Generate a secp256k1 private key in the format expected by the Bluesky services.
generate_private_key() {
  openssl ecparam --name secp256k1 --genkey --noout --outform DER \
    | tail --bytes=+8 \
    | head --bytes=32 \
    | xxd --plain --cols 32
}

# Generate a strong password that also satisfies OpenSearch's character-class requirements.
generate_opensearch_password() {
  printf 'A!%s' "$(openssl rand -hex 32)"
}

ADMIN_PASSWORD=$(generate_secret)
BGS_ADMIN_KEY=$(generate_private_key)
MODERATOR_PASSWORD=$(generate_secret)
OZONE_ADMIN_PASSWORD=$(generate_secret)
OZONE_SIGNING_KEY_HEX=$(generate_private_key)

POSTGRES_USER=pg
POSTGRES_PASSWORD=$(generate_secret)
PDS_ADMIN_PASSWORD=$(generate_secret)
PGADMIN_DEFAULT_PASSWORD=$(generate_secret)
PDS_JWT_SECRET=$(generate_secret)

PDS_PLC_ROTATION_KEY_K256_PRIVATE_KEY_HEX=$(generate_private_key)
PDS_REPO_SIGNING_KEY_K256_PRIVATE_KEY_HEX=$(generate_private_key)
SERVICE_SIGNING_KEY=$(generate_private_key)
TRIAGE_PASSWORD=$(generate_secret)

FEEDGEN_PUBLISHER_PASSWORD=$(generate_secret)
BSKY_SERVICE_SIGNING_KEY=$(generate_private_key)
BSKY_ADMIN_PASSWORDS=$(generate_secret)
BSKY_ADMIN_AUTH=$(printf 'admin:%s' "${BSKY_ADMIN_PASSWORDS}" | base64 | tr -d '\n')
OPENSEARCH_INITIAL_ADMIN_PASSWORD=$(generate_opensearch_password)
PASS=$(generate_secret)

BSKY_LABELS_FROM_ISSUER_DIDS=did:example:labeler
EXAMPLE_LABELER=did:example:labeler

# Emit dotenv-compatible assignments. The Makefile stores this output with mode 600.
printf '%s\n' \
  "ADMIN_PASSWORD=${ADMIN_PASSWORD}" \
  "BGS_ADMIN_KEY=${BGS_ADMIN_KEY}" \
  "MODERATOR_PASSWORD=${MODERATOR_PASSWORD}" \
  "OZONE_ADMIN_PASSWORD=${OZONE_ADMIN_PASSWORD}" \
  "OZONE_SIGNING_KEY_HEX=${OZONE_SIGNING_KEY_HEX}" \
  "PDS_ADMIN_PASSWORD=${PDS_ADMIN_PASSWORD}" \
  "PGADMIN_DEFAULT_PASSWORD=${PGADMIN_DEFAULT_PASSWORD}" \
  "PDS_JWT_SECRET=${PDS_JWT_SECRET}" \
  "PDS_PLC_ROTATION_KEY_K256_PRIVATE_KEY_HEX=${PDS_PLC_ROTATION_KEY_K256_PRIVATE_KEY_HEX}" \
  "PDS_REPO_SIGNING_KEY_K256_PRIVATE_KEY_HEX=${PDS_REPO_SIGNING_KEY_K256_PRIVATE_KEY_HEX}" \
  "POSTGRES_USER=${POSTGRES_USER}" \
  "POSTGRES_PASSWORD=${POSTGRES_PASSWORD}" \
  "SERVICE_SIGNING_KEY=${SERVICE_SIGNING_KEY}" \
  "TRIAGE_PASSWORD=${TRIAGE_PASSWORD}" \
  "FEEDGEN_PUBLISHER_PASSWORD=${FEEDGEN_PUBLISHER_PASSWORD}" \
  "BSKY_SERVICE_SIGNING_KEY=${BSKY_SERVICE_SIGNING_KEY}" \
  "BSKY_ADMIN_PASSWORDS=${BSKY_ADMIN_PASSWORDS}" \
  "BSKY_ADMIN_AUTH=${BSKY_ADMIN_AUTH}" \
  "BSKY_LABELS_FROM_ISSUER_DIDS=${BSKY_LABELS_FROM_ISSUER_DIDS}" \
  "EXAMPLE_LABELER=${EXAMPLE_LABELER}" \
  "OPENSEARCH_INITIAL_ADMIN_PASSWORD=${OPENSEARCH_INITIAL_ADMIN_PASSWORD}" \
  "PASS=${PASS}"
