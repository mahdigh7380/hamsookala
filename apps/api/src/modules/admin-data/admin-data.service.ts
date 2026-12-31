import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

const TABLES: Record<string, { model: string; select: any; deletable?: boolean; previewOnly?: boolean }> = {
  users: {
    model: 'user',
    select: { id: true, phone: true, username: true, fullName: true, shopName: true, status: true, role: { select: { code: true, nameFa: true } }, createdAt: true },
  },
  products: {
    model: 'product',
    select: { id: true, sku: true, name: true, categoryId: true, isActive: true, isAvailable: true, createdAt: true },
  },
  categories: {
    model: 'category',
    select: { id: true, name: true, slug: true, parentId: true, isActive: true, createdAt: true },
  },
  orders: {
    model: 'order',
    select: { id: true, orderNumber: true, userId: true, status: true, createdAt: true },
  },
  order_inquiries: {
    model: 'orderInquiry',
    select: { id: true, reference: true, phone: true, status: true, createdAt: true },
  },
  catalog_import_batches: {
    model: 'catalogImportBatch',
    select: { id: true, fileName: true, mode: true, status: true, errorCount: true, createdAt: true },
    deletable: true,
    previewOnly: true,
  },
  otp_codes: {
    model: 'otpCode',
    select: { id: true, phone: true, expiresAt: true, consumedAt: true, createdAt: true },
    deletable: true,
  },
};

@Injectable()
export class AdminDataService {
  constructor(private readonly prisma: PrismaService) {}

  private config(table: string) {
    const config = TABLES[table];
    if (!config) throw new ForbiddenException('این جدول در پنل مدیریت داده مجاز نیست');
    return config;
  }

  async overview() {
    const entries = await Promise.all(Object.entries(TABLES).map(async ([table, config]) => ({
      table,
      count: await (this.prisma as any)[config.model].count(),
      deletable: Boolean(config.deletable),
    })));
    return entries;
  }

  async list(table: string) {
    const config = this.config(table);
    return (this.prisma as any)[config.model].findMany({
      select: config.select,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async remove(table: string, id: string, adminId: string, confirmed: boolean) {
    const config = this.config(table);
    if (!confirmed) {
      throw new BadRequestException('برای حذف فیزیکی، تایید صریح مدیر با هدر X-Confirm-Hard-Delete: DELETE الزامی است');
    }
    if (!config.deletable) {
      throw new ForbiddenException('حذف فیزیکی این داده به دلیل سوابق مالی یا حریم خصوصی مجاز نیست');
    }
    const db = (this.prisma as any)[config.model];
    const record = await db.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('رکورد یافت نشد');
    if (config.previewOnly && record.status !== 'PREVIEW') {
      throw new ForbiddenException('فقط پیش‌نمایش‌های import که هنوز اعمال نشده‌اند قابل حذف هستند');
    }

    return this.prisma.$transaction(async (tx: any) => {
      await tx[config.model].delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'ADMIN_DATA_HARD_DELETED',
          entityType: table,
          entityId: id,
          beforeData: { table, id },
          afterData: { deleted: true },
        },
      });
      return { deleted: true, table, id };
    });
  }
}
