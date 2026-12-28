#!/usr/bin/env bash
set -euo pipefail

# Hamsookala Automated Server Management Panel
APP_DIR="${APP_DIR:-/opt/hamsookala}"
ENV_FILE="${APP_DIR}/.env"

ensure_env() {
  if [[ ! -f "${ENV_FILE}" ]]; then
    echo "فایل .env در ${ENV_FILE} یافت نشد. در حال ساخت از .env.example..."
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
  docker compose up -d --build
  docker compose exec -w /app/apps/api api npx prisma db push
  docker compose exec -w /app/apps/api api node dist/prisma/seed.js
  echo "به‌روزرسانی و استقرار با موفقیت انجام شد."
}

change_domain() {
  read -rp "دامنه جدید (مثلاً shop.example.com): " DOMAIN
  if [[ -z "${DOMAIN}" ]]; then
    echo "دامنه نمی‌تواند خالی باشد."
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
  echo "دامنه ${DOMAIN} با موفقیت تنظیم و SSL فعال شد."
}

change_admin_phone() {
  read -rp "شماره موبایل جدید مدیر ارشد (09xxxxxxxxx): " NEW_PHONE
  if [[ ! "${NEW_PHONE}" =~ ^09[0-9]{9}$ ]]; then
    echo "فرمت شماره موبایل نامعتبر است."
    return
  fi
  cd "${APP_DIR}"
  docker compose exec postgres psql -U "${POSTGRES_USER:-hamsookala}" -d "${POSTGRES_DB:-hamsookala}" -c \
    "UPDATE users SET phone = '${NEW_PHONE}', status = 'APPROVED', \"isPhoneVerified\" = true WHERE \"roleId\" = (SELECT id FROM roles WHERE code = 'SUPER_ADMIN');"
  echo "شماره مدیر ارشد به ${NEW_PHONE} تغییر یافت."
}

configure_sms() {
  echo "انتخاب سرویس پیامک:"
  echo "1) حالت تست (dev - نمایش کد در پاسخ API)"
  echo "2) کاوه‌نگار (kavenegar)"
  echo "3) ملی‌پیامک (melipayamak)"
  echo "4) sms.ir"
  read -rp "شماره گزینه: " CHOICE
  case "${CHOICE}" in
    1)
      update_env_key "SMS_PROVIDER" "dev"
      update_env_key "OTP_DEV_ECHO" "true"
      ;;
    2)
      read -rp "API Key کاوه‌نگار: " KEY
      read -rp "نام الگوی Verify (Template): " TPL
      update_env_key "SMS_PROVIDER" "kavenegar"
      update_env_key "SMS_API_KEY" "${KEY}"
      update_env_key "SMS_TEMPLATE" "${TPL}"
      update_env_key "OTP_DEV_ECHO" "false"
      ;;
    3)
      read -rp "API Key ملی‌پیامک: " KEY
      read -rp "شماره خط ارسال‌کننده: " SENDER
      update_env_key "SMS_PROVIDER" "melipayamak"
      update_env_key "SMS_API_KEY" "${KEY}"
      update_env_key "SMS_SENDER" "${SENDER}"
      update_env_key "OTP_DEV_ECHO" "false"
      ;;
    4)
      read -rp "API Key سرویس sms.ir: " KEY
      read -rp "Template ID: " TPL
      update_env_key "SMS_PROVIDER" "smsir"
      update_env_key "SMS_API_KEY" "${KEY}"
      update_env_key "SMS_TEMPLATE" "${TPL}"
      update_env_key "OTP_DEV_ECHO" "false"
      ;;
    *) echo "گزینه نامعتبر."; return ;;
  esac
  cd "${APP_DIR}" && docker compose up -d api
  echo "تنظیمات پیامک ذخیره و سرویس API ری‌استارت شد."
}

run_backup() {
  cd "${APP_DIR}"
  set -a && source "${ENV_FILE}" && set +a
  "${APP_DIR}/docker/backup/backup.sh"
}

while true; do
  echo ""
  echo "======================================"
  echo "  پنل مدیریت سرور همسوکالا (Hamsookala)"
  echo "======================================"
  echo "1) به‌روزرسانی و دیپلوی خودکار (git pull + build + migrate + seed)"
  echo "2) تغییر دامنه و دریافت SSL خودکار"
  echo "3) تغییر شماره موبایل مدیر ارشد (Super Admin)"
  echo "4) تنظیمات اتصال به سامانه پیامکی (OTP)"
  echo "5) گرفتن بکاپ رمزنگاری‌شده همین الان"
  echo "0) خروج"
  read -rp "انتخاب شما: " OPT
  case "${OPT}" in
    1) deploy_update ;;
    2) change_domain ;;
    3) change_admin_phone ;;
    4) configure_sms ;;
    5) run_backup ;;
    0) exit 0 ;;
    *) echo "گزینه نامعتبر." ;;
  esac
done
