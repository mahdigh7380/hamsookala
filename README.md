# همسوکالا (Hamsookala)

سامانه جامع فروش عمده لوازم جانبی موبایل مجموعه **لیام** با معماری **Modular Monolith**.

## ساختار پروژه
- `apps/api`: بک‌اند **NestJS** + **Prisma** (PostgreSQL) + **Redis** + **Swagger** (`/api/docs`)
- `apps/web`: فرانت‌اند **Next.js 14** (App Router، **Tailwind CSS RTL**، **PWA**)
- `packages/shared`: تایپ‌ها، enumها، ثابت‌های مالی و Zod schemaهای مشترک
- `docker/backup/backup.sh`: اسکریپت بکاپ ساعتی رمزنگاری‌شده (AES-256-CBC + نگهداری ۳۰ روزه)

## فازهای تکمیل‌شده
1. **زیرساخت، Auth و RBAC**: OTP هش‌شده، JWT چرخشی، ۶ نقش اولیه و ۱۹ مجوز حساس
2. **محصولات، موتور قیمت‌گذاری، نرخ درهم و آپلود لیست قیمت**: `Decimal.js`، ۳ سطح قیمت، گرد کردن به نزدیک‌ترین ۱۰۰۰ تومان، عدم افشای قیمت درهم، TGJU Provider و پارس هوشمند `price_list.xlsx`
3. **مشتریان، شبکه فروش و پورسانت**: تاریخچه سطح قیمت، جلوگیری از چرخه (Cycle Detection)، پورسانت دو سطحی ۵٪ و ۳٪ با کلید یکتا
4. **کیف پول و دفتر کل دوطرفه**: شارژ نقدی (`1×`) و چکی (`÷ 1.12`)، سقف اعتبار منفی، سند معکوس
5. **سفارش، اصلاح نسخه‌ای و تسویه ترکیبی**: تأیید مجدد مشتری پس از اصلاح مدیر، چک حداکثر ۱۰۰ روزه، اضافه‌پرداخت `÷ 1.12` و کسری نقدی `÷ 1.15`
6. **اتصال امن ربات تلگرام**: امضای HMAC-SHA256، جلوگیری از `telegramUserId` تکراری و `Transactional Outbox`
7. **داشبوردهای فارسی RTL و PWA**: `/admin`، `/dashboard`، `/login`
8. **بکاپ ساعتی رمزنگاری‌شده و مستندات استقرار**

## اجرای پروژه
```bash
cp .env.example .env
docker compose up -d postgres redis
npm install
npm run build --workspace=@hamsookala/shared
npm run prisma:generate --workspace=@hamsookala/api
npm run prisma:migrate --workspace=@hamsookala/api
npm run prisma:seed --workspace=@hamsookala/api
npm run dev:api   # http://localhost:4000/api/docs
npm run dev:web   # http://localhost:3000
```

## اجرای تست‌ها
```bash
npm run test --workspace=@hamsookala/api
```

## بکاپ خودکار ساعتی (Cron)
```cron
0 * * * * DATABASE_URL=... BACKUP_ENCRYPTION_KEY=... /path/to/docker/backup/backup.sh >> /var/log/hamsookala-backup.log 2>&1
```
