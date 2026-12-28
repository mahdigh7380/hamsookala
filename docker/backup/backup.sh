#!/usr/bin/env bash
set -euo pipefail

# Hamsookala Hourly Encrypted Backup Script
# Requires: DATABASE_URL, BACKUP_ENCRYPTION_KEY (kept separate from BACKUP_DIR)

BACKUP_DIR="${BACKUP_DIR:-/var/backups/hamsookala}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
WORKDIR="$(mktemp -d)"
ARCHIVE_PATH="${BACKUP_DIR}/hamsookala_${TIMESTAMP}.tar.gz.enc"

if [[ -z "${DATABASE_URL:-}" || -z "${BACKUP_ENCRYPTION_KEY:-}" ]]; then
  echo "ERROR: DATABASE_URL and BACKUP_ENCRYPTION_KEY must be set." >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

echo "[${TIMESTAMP}] Starting PostgreSQL dump..."
pg_dump "${DATABASE_URL}" > "${WORKDIR}/database.sql"

for dir in storage uploads; do
  if [[ -d "${dir}" ]]; then
    cp -r "${dir}" "${WORKDIR}/${dir}"
  fi
done

echo "[${TIMESTAMP}] Archiving and encrypting backup..."
tar -czf - -C "${WORKDIR}" . | openssl enc -aes-256-cbc -salt -pbkdf2 \
  -pass env:BACKUP_ENCRYPTION_KEY \
  -out "${ARCHIVE_PATH}"

chmod 600 "${ARCHIVE_PATH}"
rm -rf "${WORKDIR}"

echo "[${TIMESTAMP}] Pruning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "hamsookala_*.tar.gz.enc" -mtime +"${RETENTION_DAYS}" -delete

echo "[${TIMESTAMP}] Backup completed: ${ARCHIVE_PATH}"
