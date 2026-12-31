import { Prisma, PrismaClient } from '@prisma/client';
import { RoleCode } from '@hamsookala/shared';
import { createPrismaPgAdapter } from '../src/common/prisma/prisma.adapter';
import { loadPrismaEnv } from '../src/common/prisma/prisma.env';

loadPrismaEnv();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required');
const prisma = new PrismaClient({
  adapter: createPrismaPgAdapter(connectionString),
});

const INITIAL_ROLES = [
  { code: RoleCode.SUPER_ADMIN, nameFa: 'مدیر ارشد (Super Admin)', description: 'دسترسی کامل به تمام ماژول‌ها و تنظیمات امنیتی' },
  { code: RoleCode.ADMIN, nameFa: 'مدیر سیستم', description: 'مدیریت کاربران، محصولات، سفارش‌ها و گزارش‌ها' },
  { code: RoleCode.ACCOUNTANT, nameFa: 'حسابدار', description: 'مدیریت پرداخت‌ها، چک‌ها، کیف پول و دفتر کل' },
  { code: RoleCode.WAREHOUSE_OPERATOR, nameFa: 'مسئول انبار', description: 'مشاهده فاکتورها و جمع‌آوری کالا بر اساس کد کالا' },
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
  { code: 'content.write', module: 'content', nameFa: 'ویرایش بنرها و محتوای سایت', isSensitive: false },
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
  { key: 'payment.account_holder', value: 'همسوکالا', group: 'payment', description: 'نام صاحب حساب' },
  { key: 'registration.require_referrer', value: false, group: 'registration', description: 'آیا ثبت‌نام بدون معرف مجاز است یا خیر' },
  { key: 'pricing.rounding_mode', value: 'ROUND_HALF_UP', group: 'pricing', description: 'سیاست گرد کردن قیمت به نزدیک‌ترین ۱۰۰۰ تومان' },
  { key: 'pricing.rounding_step', value: 1000, group: 'pricing', description: 'گام گرد کردن قیمت (تومان)' },
  { key: 'exchange_rate.auto_update_enabled', value: true, group: 'exchange_rate', description: 'فعال‌سازی به‌روزرسانی خودکار نرخ درهم از TGJU' },
  { key: 'exchange_rate.schedule_hours', value: [9, 13, 17], group: 'exchange_rate', description: 'ساعت‌های به‌روزرسانی خودکار نرخ درهم' },
  { key: 'exchange_rate.fallback_rate_toman', value: null, group: 'exchange_rate', description: 'نرخ جایگزین در صورت قطعی TGJU' },
  { key: 'branding.logo_url', value: '', group: 'branding', description: 'آدرس لوگو اختصاصی سایت' },
  { key: 'branding.site_title', value: 'همسوکالا', group: 'branding', description: 'نام نمایشی سایت' },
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

  const ROLE_PERMISSION_MAP: Record<string, string[]> = {
    [RoleCode.ADMIN]: [
      'users.read',
      'users.approve',
      'users.price_level.update',
      'products.read',
      'products.write',
      'products.aed.view',
      'catalog.import',
      'content.write',
      'exchange_rate.manage',
      'orders.manage',
      'payments.verify',
      'cheques.verify',
      'wallet.adjust',
      'wallet.credit_limit.update',
      'referral.manage',
      'ledger.read',
      'audit.read',
      'settings.manage',
    ],
    [RoleCode.ACCOUNTANT]: [
      'users.read',
      'payments.verify',
      'cheques.verify',
      'wallet.adjust',
      'wallet.credit_limit.update',
      'ledger.read',
      'orders.manage',
    ],
    [RoleCode.WAREHOUSE_OPERATOR]: ['products.read', 'orders.manage'],
    [RoleCode.SALES_MANAGER]: ['users.read', 'products.read', 'orders.manage'],
    [RoleCode.CUSTOMER]: ['products.read'],
  };

  const permByCode = new Map(allPerms.map((p: { code: string; id: string }) => [p.code, p.id]));
  for (const [roleCode, codes] of Object.entries(ROLE_PERMISSION_MAP)) {
    const role = await prisma.role.findUnique({ where: { code: roleCode } });
    if (!role) continue;
    for (const code of codes) {
      const permId = permByCode.get(code);
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
  }

  for (const setting of INITIAL_SETTINGS) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: {
        ...setting,
        value: setting.value === null ? (Prisma as any).JsonNull : setting.value,
      },
    });
  }

  const TEST_USERS = [
    { phone: '09100000001', username: 'super_admin_test', fullName: 'مدیر ارشد تست', roleCode: RoleCode.SUPER_ADMIN, status: 'APPROVED' as const },
    { phone: '09100000002', username: 'admin_test', fullName: 'مدیر سیستم تست', roleCode: RoleCode.ADMIN, status: 'APPROVED' as const },
    { phone: '09100000003', username: 'accountant_test', fullName: 'حسابدار تست', roleCode: RoleCode.ACCOUNTANT, status: 'APPROVED' as const },
    { phone: '09100000004', username: 'warehouse_test', fullName: 'مسئول انبار تست', roleCode: RoleCode.WAREHOUSE_OPERATOR, status: 'APPROVED' as const },
    { phone: '09100000005', username: 'sales_manager_test', fullName: 'مدیر فروش تست', roleCode: RoleCode.SALES_MANAGER, status: 'APPROVED' as const },
    { phone: '09100000006', username: 'customer_test', fullName: 'مشتری همکار تست', roleCode: RoleCode.CUSTOMER, status: 'APPROVED' as const },
  ];

  for (const u of TEST_USERS) {
    const role = await prisma.role.findUnique({ where: { code: u.roleCode } });
    if (role) {
      await prisma.user.upsert({
        where: { phone: u.phone },
        update: {},
        create: {
          phone: u.phone,
          username: u.username,
          fullName: u.fullName,
          roleId: role.id,
          status: u.status,
          isPhoneVerified: true,
        },
      });
    }
  }

  const hasRate = await prisma.exchangeRate.findFirst({ where: { pair: 'AED_TOMAN', status: 'SUCCESS' } });
  if (!hasRate) {
    await prisma.exchangeRate.create({
      data: { pair: 'AED_TOMAN', rate: '78129.0000', source: 'MANUAL', status: 'SUCCESS' },
    });
  }

  const cableCat = await prisma.category.upsert({
    where: { name: 'کابل' },
    update: {},
    create: { name: 'کابل', slug: 'cable', sortOrder: 1 },
  });

  const SAMPLE_PRODUCTS = [
    { sku: '1446', name: 'کابل S23 ORG', aedBasePrice: '5.529301', description: 'طول ۱.۸ متر، اتصال USB-C به USB-C، اورجینال سامسونگ' },
    { sku: '1419', name: 'کابل اصلی آیفون 17', aedBasePrice: '24.480151', description: 'برند Apple، ۶۰ وات، طول ۱ متر، کنفی' },
    { sku: '1365', name: 'کابل تایپ سی XF622', aedBasePrice: '3.147319', description: 'کابل ژله‌ای، فست و دیتا، تمام مس' },
  ];

  for (const prod of SAMPLE_PRODUCTS) {
    await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {},
      create: { ...prod, categoryId: cableCat.id, isActive: true, isAvailable: true },
    });
  }

  console.log('Seed completed: roles, permissions, default settings, test users, and sample products initialized.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
