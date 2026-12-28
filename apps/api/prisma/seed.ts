import { Prisma, PrismaClient } from '@prisma/client';
import { RoleCode } from '@hamsookala/shared';

const prisma = new PrismaClient();

const INITIAL_ROLES = [
  { code: RoleCode.SUPER_ADMIN, nameFa: 'مدیر ارشد (Super Admin)', description: 'دسترسی کامل به تمام ماژول‌ها و تنظیمات امنیتی' },
  { code: RoleCode.ADMIN, nameFa: 'مدیر سیستم', description: 'مدیریت کاربران، محصولات، سفارش‌ها و گزارش‌ها' },
  { code: RoleCode.ACCOUNTANT, nameFa: 'حسابدار', description: 'مدیریت پرداخت‌ها، چک‌ها، کیف پول و دفتر کل' },
  { code: RoleCode.WAREHOUSE_OPERATOR, nameFa: 'مسئول انبار', description: 'مشاهده فاکتورها و جمع‌آوری کالا بر اساس SKU' },
  { code: RoleCode.SALES_MANAGER, nameFa: 'مدیر فروش', description: 'مدیریت سفارش‌ها، مشتریان و شبکه فروش' },
  { code: RoleCode.CUSTOMER, nameFa: 'مشتری / همکار', description: 'مغازه‌دار یا همکار عمده‌فروش' },
];

const INITIAL_PERMISSIONS = [
  { code: 'rbac.manage', module: 'rbac', nameFa: 'مدیریت نقش‌ها و دسترسی‌ها', isSensitive: true },
  { code: 'users.read', module: 'users', nameFa: 'مشاهده کاربران', isSensitive: false },
  { code: 'users.approve', module: 'users', nameFa: 'تأیید/رد/مسدود کردن کاربران', isSensitive: true },
  { code: 'users.price_level.update', module: 'users', nameFa: 'تغییر سطح قیمت مشتری', isSensitive: true },
  { code: 'products.read', module: 'products', nameFa: 'مشاهده محصولات', isSensitive: false },
  { code: 'products.write', module: 'products', nameFa: 'افزودن و ویرایش محصولات', isSensitive: false },
  { code: 'products.aed.view', module: 'products', nameFa: 'مشاهده قیمت پایه درهمی', isSensitive: true },
  { code: 'catalog.import', module: 'catalog', nameFa: 'آپلود لیست قیمت Excel', isSensitive: true },
  { code: 'exchange_rate.manage', module: 'exchange_rate', nameFa: 'مدیریت نرخ درهم', isSensitive: true },
  { code: 'orders.manage', module: 'orders', nameFa: 'مدیریت و اصلاح سفارش‌ها', isSensitive: false },
  { code: 'payments.verify', module: 'payments', nameFa: 'تأیید پرداخت‌ها', isSensitive: true },
  { code: 'cheques.verify', module: 'cheques', nameFa: 'تأیید یا رد چک‌ها', isSensitive: true },
  { code: 'wallet.adjust', module: 'wallet', nameFa: 'شارژ و اصلاح تراکنش کیف پول', isSensitive: true },
  { code: 'wallet.credit_limit.update', module: 'wallet', nameFa: 'تغییر سقف اعتبار منفی', isSensitive: true },
  { code: 'referral.manage', module: 'referral', nameFa: 'تغییر معرف و ساختار شبکه', isSensitive: true },
  { code: 'ledger.read', module: 'accounting', nameFa: 'مشاهده دفتر کل و گزارش مالی', isSensitive: true },
  { code: 'audit.read', module: 'audit', nameFa: 'مشاهده لاگ‌های ممیزی', isSensitive: true },
  { code: 'settings.manage', module: 'settings', nameFa: 'تغییر تنظیمات سیستم', isSensitive: true },
  { code: 'backup.manage', module: 'backup', nameFa: 'مدیریت بکاپ و بازیابی', isSensitive: true },
];

const INITIAL_SETTINGS = [
  { key: 'accountant.full_name', value: 'سید علی طباطبایی', group: 'payment', description: 'نام حسابدار جهت ثبت چک' },
  { key: 'accountant.national_id', value: '5430045454', group: 'payment', description: 'کد ملی حسابدار جهت ثبت چک' },
  { key: 'payment.card_number', value: '', group: 'payment', description: 'شماره کارت جهت پرداخت کارت‌به‌کارت' },
  { key: 'payment.iban', value: '', group: 'payment', description: 'شماره شبا جهت پرداخت کارت‌به‌کارت' },
  { key: 'payment.account_holder', value: 'مجموعه لیام', group: 'payment', description: 'نام صاحب حساب' },
  { key: 'registration.require_referrer', value: false, group: 'registration', description: 'آیا ثبت‌نام بدون معرف مجاز است یا خیر' },
  { key: 'pricing.rounding_mode', value: 'ROUND_HALF_UP', group: 'pricing', description: 'سیاست گرد کردن قیمت به نزدیک‌ترین ۱۰۰۰ تومان' },
  { key: 'pricing.rounding_step', value: 1000, group: 'pricing', description: 'گام گرد کردن قیمت (تومان)' },
  { key: 'exchange_rate.auto_update_enabled', value: true, group: 'exchange_rate', description: 'فعال‌سازی به‌روزرسانی خودکار نرخ درهم از TGJU' },
  { key: 'exchange_rate.schedule_hours', value: [9, 13, 17], group: 'exchange_rate', description: 'ساعت‌های به‌روزرسانی خودکار نرخ درهم' },
  { key: 'exchange_rate.fallback_rate_toman', value: null, group: 'exchange_rate', description: 'نرخ جایگزین در صورت قطعی TGJU' },
];

async function main() {
  for (const role of INITIAL_ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { nameFa: role.nameFa, description: role.description },
      create: role,
    });
  }

  for (const perm of INITIAL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { nameFa: perm.nameFa, module: perm.module, isSensitive: perm.isSensitive },
      create: perm,
    });
  }

  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.SUPER_ADMIN } });
  const allPerms = await prisma.permission.findMany();
  for (const perm of allPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: superAdmin.id, permissionId: perm.id } },
      update: {},
      create: { roleId: superAdmin.id, permissionId: perm.id },
    });
  }

  for (const setting of INITIAL_SETTINGS) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: {
        ...setting,
        value: setting.value === null ? Prisma.JsonNull : setting.value,
      },
    });
  }

  console.log('Seed completed: roles, permissions, and default settings initialized.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
