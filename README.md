# همسوکالا (Hamsookala)

سامانه فروش عمده لوازم جانبی موبایل **همسوکالا** با معماری Modular Monolith، فرانت‌اند فارسی RTL و بک‌اند NestJS.

## ساختار پروژه

- `apps/api`: NestJS + Prisma/PostgreSQL + Redis + Swagger (`/api/docs`)
- `apps/web`: Next.js 14 App Router + Tailwind CSS RTL + PWA
- `packages/shared`: enumها، تایپ‌ها، ثابت‌های مالی و Zod schemaها
- `price_list.xlsx`: منبع محصولات، دسته‌ها، قیمت‌ها و تصاویر embedded
- `scripts/build-catalog-from-excel.js`: ساخت snapshot عمومی بدون قیمت و استخراج تصاویر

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

## کاتالوگ Excel

برای بازسازی snapshot عمومی و تصاویر از ریشه پروژه:

```bash
npm run catalog:build
```

خروجی:

- `apps/web/src/content/catalog.json`: ۱۵۳ محصول و ۱۳ دسته از workbook فعلی، بدون فیلدهای قیمت
- `apps/web/public/products/excel/`: تصاویر استخراج‌شده از `xl/media`

برای import به دیتابیس، ابتدا preview بگیرید:

```bash
npm run catalog:import
# بعد از بررسی، اعمال اتمیک:
npm run catalog:import -- --commit
```

همچنین مدیر می‌تواند از `/admin/catalog` فایل `.xlsx` را آپلود کند. endpoint آپلود تصاویر embedded را استخراج و پیش‌نمایش تعداد اضافه/به‌روزرسانی/غیرفعال‌سازی و خطاهای ردیف را نشان می‌دهد؛ تا تایید مدیر چیزی commit نمی‌شود.

### endpointهای کاتالوگ

- `GET /api/v1/products/catalog`: صفحه‌بندی، جست‌وجو، دسته/زیر دسته و فیلتر attributes
- `GET /api/v1/products/:identifier`: جزئیات بر اساس slug، SKU یا ID
- `GET /api/v1/categories`: دسته‌ها و hierarchy
- `POST /api/v1/admin/catalog-import/upload`: آپلود Excel با پیش‌نمایش
- `POST /api/v1/admin/catalog-import/:batchId/commit`: اعمال تراکنشی پیش‌نمایش
- `GET|POST|PATCH /api/v1/products` و `/api/v1/categories`: عملیات مدیریتی با RBAC

## قیمت فقط برای کاربران تاییدشده

قیمت‌ها در HTML عمومی، JSON-LD و payload کلاینت مهمان وجود ندارند. API برای مهمان و حساب `PENDING` فقط پرچم `pricesVisible: false` و `priceLoginRequired: true` برمی‌گرداند و فیلدهای قیمت را حذف می‌کند. برای حساب `APPROVED`، قیمت نهایی با `Decimal` و نرخ درهم روی سرور محاسبه می‌شود؛ قیمت پایه درهم و نرخ به کلاینت ارسال نمی‌شود. endpointهای عمومی JWT را به‌صورت optional می‌خوانند تا همان حساب تاییدشده قیمت مجاز را دریافت کند.

## ویرایش محتوا و مدیریت

- `/admin/content`: ویرایش بنرها، متن‌ها، تماس، فوتر، وبلاگ و مدل‌های گلس از طریق `site.content.json` و ذخیره در `SiteContent`
- `/admin/catalog`: ویرایش محصول، attributes/features/images، ساخت دسته و زیر دسته، و import Excel
- `apps/web/src/content/site.content.json`: fallback محلی محتوا برای زمانی که API در دسترس نیست

محتوای عمومی از `GET /api/v1/content/site` خوانده می‌شود و فیلدهای قیمت از آن نیز scrub می‌شوند. قیمت محصول نباید در JSON محتوا ذخیره شود.

## سفارش گلس و مدل دلخواه

صفحه `/glass` انتخاب مدل، تنوع، تعداد دلخواه، مدل سفارشی و سبد سفارش را پشتیبانی می‌کند. فرم به endpoint عمومی زیر متصل است:

```text
POST /api/v1/orders/intake
```

درخواست مهمان در `order_inquiries` با وضعیت `PENDING_REVIEW` ذخیره می‌شود. قیمت ارسالی مرورگر هرگز قابل اعتماد نیست و `unitPriceToman` در بک‌اند صفر/بی‌اثر می‌شود؛ فاکتور نهایی پس از بررسی تیم فروش صادر می‌شود.

## تست و build

```bash
npm test -- --runInBand
npm run build
```

تست‌های کاتالوگ شامل مهمان، `PENDING` و `APPROVED` و همچنین پارس ردیف‌های واقعی Excel هستند.

## بکاپ خودکار ساعتی (Cron)

```cron
0 * * * * DATABASE_URL=... BACKUP_ENCRYPTION_KEY=... /path/to/docker/backup/backup.sh >> /var/log/hamsookala-backup.log 2>&1
```
