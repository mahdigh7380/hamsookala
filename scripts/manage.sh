#!/usr/bin/env bash
set -euo pipefail

# Hamsookala Automated Server Management Panel (Finglish)
APP_DIR="${APP_DIR:-/opt/hamsookala}"
ENV_FILE="${APP_DIR}/.env"

ensure_env() {
  if [[ ! -f "${ENV_FILE}" ]]; then
    echo "File .env dar ${ENV_FILE} peyda nashod. Dar hal sakht az .env.example..."
    cp "${APP_DIR}/.env.example" "${ENV_FILE}"
  fi
}

update_env_key() {
  local key="$1"
  local val="$2"
  ensure_env
  if grep -q "^${key}=" "${ENV_FILE}"; then
    sed -i "s|^${key}=.*|${key}=${val}|" "${ENV_FILE}"
  else
    echo "${key}=${val}" >> "${ENV_FILE}"
  fi
}

deploy_update() {
  cd "${APP_DIR}"
  git pull
  # Build first, then prepare the legacy schema before starting the new API.
  # The preparation is idempotent and never resets or deletes existing data.
  docker compose build api web
  docker compose up -d postgres redis
  docker compose run --rm --no-deps -w /app/apps/api api node prisma/prepare-database.js
  docker compose run --rm --no-deps -w /app/apps/api api npx prisma db push
  docker compose up -d
  docker compose exec -w /app/apps/api api node dist/prisma/seed.js
  echo "Berooz-resani va deploy ba movafaghiat anjam shod."
}

change_domain() {
  read -rp "Domain jadid (masalan shop.example.com): " DOMAIN
  if [[ -z "${DOMAIN}" ]]; then
    echo "Domain nemitavanad khali bashad."
    return
  fi
  update_env_key "CORS_ORIGIN" "https://${DOMAIN}"

  cat > /etc/nginx/sites-available/hamsookala <<EOF
server {
    listen 80;
    server_name ${DOMAIN};

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF
  ln -sf /etc/nginx/sites-available/hamsookala /etc/nginx/sites-enabled/hamsookala
  nginx -t && systemctl reload nginx
  certbot --nginx -d "${DOMAIN}"
  cd "${APP_DIR}" && docker compose up -d api
  echo "Domain ${DOMAIN} ba movafaghiat tanzim va SSL faal shod."
}

change_admin_phone() {
  read -rp "Shomare mobile jadid Super Admin (09xxxxxxxxx): " NEW_PHONE
  if [[ ! "${NEW_PHONE}" =~ ^09[0-9]{9}$ ]]; then
    echo "Format shomare mobile namotabar ast."
    return
  fi
  cd "${APP_DIR}"
  docker compose exec postgres psql -U "${POSTGRES_USER:-hamsookala}" -d "${POSTGRES_DB:-hamsookala}" -c \
    "UPDATE users SET phone = '${NEW_PHONE}', status = 'APPROVED', \"isPhoneVerified\" = true WHERE \"roleId\" = (SELECT id FROM roles WHERE code = 'SUPER_ADMIN');"
  echo "Shomare Super Admin be ${NEW_PHONE} taghir yaft."
}

configure_sms() {
  echo "Entekhab service payamak:"
  echo "1) Halat test (dev - namayesh code dar pasokh API)"
  echo "2) Kavenegar"
  echo "3) Melipayamak"
  echo "4) sms.ir"
  read -rp "Shomare gozine: " CHOICE
  case "${CHOICE}" in
    1)
      update_env_key "SMS_PROVIDER" "dev"
      update_env_key "OTP_DEV_ECHO" "true"
      ;;
    2)
      read -rp "API Key Kavenegar: " KEY
      read -rp "Name Template Verify: " TPL
      update_env_key "SMS_PROVIDER" "kavenegar"
      update_env_key "SMS_API_KEY" "${KEY}"
      update_env_key "SMS_TEMPLATE" "${TPL}"
      update_env_key "OTP_DEV_ECHO" "false"
      ;;
    3)
      read -rp "API Key Melipayamak: " KEY
      read -rp "Shomare khat ersal konande: " SENDER
      update_env_key "SMS_PROVIDER" "melipayamak"
      update_env_key "SMS_API_KEY" "${KEY}"
      update_env_key "SMS_SENDER" "${SENDER}"
      update_env_key "OTP_DEV_ECHO" "false"
      ;;
    4)
      read -rp "API Key sms.ir: " KEY
      read -rp "Template ID: " TPL
      update_env_key "SMS_PROVIDER" "smsir"
      update_env_key "SMS_API_KEY" "${KEY}"
      update_env_key "SMS_TEMPLATE" "${TPL}"
      update_env_key "OTP_DEV_ECHO" "false"
      ;;
    *) echo "Gozine namotabar."; return ;;
  esac
  cd "${APP_DIR}" && docker compose up -d api
  echo "Tanzimat payamak zakhire va service API restart shod."
}

run_backup() {
  cd "${APP_DIR}"
  set -a && source "${ENV_FILE}" && set +a
  "${APP_DIR}/docker/backup/backup.sh"
}

while true; do
  echo ""
  echo "========================================="
  echo "  Panel Modiriat Server Hamsookala"
  echo "========================================="
  echo "1) Update va deploy khodkar (git pull + build + db push + seed)"
  echo "2) Taghir domain va daryaft SSL khodkar"
  echo "3) Taghir shomare mobile Super Admin"
  echo "4) Tanzimat samane payamaki (OTP)"
  echo "5) Gereftan backup ramznegari shode hamin alan"
  echo "0) Khorooj"
  read -rp "Entekhab shoma: " OPT
  case "${OPT}" in
    1) deploy_update ;;
    2) change_domain ;;
    3) change_admin_phone ;;
    4) configure_sms ;;
    5) run_backup ;;
    0) exit 0 ;;
    *) echo "Gozine namotabar." ;;
  esac
done
