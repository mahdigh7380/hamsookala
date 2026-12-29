import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

function scrubPublicContent(value: unknown, key = ''): unknown {
  if (key === 'pricesVisible' || key === 'priceLoginRequired') return value;
  if (/price|aedbase|exchangerate|تومان|درهم/i.test(key)) return undefined;
  if (Array.isArray(value)) return value.map((item) => scrubPublicContent(item)).filter((item) => item !== undefined);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .map(([childKey, childValue]) => [childKey, scrubPublicContent(childValue, childKey)] as const)
      .filter(([, childValue]) => childValue !== undefined));
  }
  if (typeof value === 'string') {
    return value.replace(/(?:\d[\d,.]*\s*(?:تومان|درهم)|(?:تومان|درهم)\s*\d[\d,.]*)/gi, '[قیمت مخفی]');
  }
  return value;
}

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  async getSite() {
    const record = await (this.prisma as any).siteContent.findUnique({ where: { key: 'site' } });
    // An empty object keeps the endpoint valid JSON on a fresh database. The
    // web fallback merges this with the bundled site.content.json.
    return record?.data ? scrubPublicContent(record.data) : {};
  }

  async updateSite(data: unknown, adminId: string) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new BadRequestException('محتوای سایت باید یک شیء JSON معتبر باشد');
    }
    // Never persist price-bearing content, even if a client sends it directly.
    const cleanData = scrubPublicContent(data) as Record<string, unknown>;
    const record = await (this.prisma as any).siteContent.upsert({
      where: { key: 'site' },
      update: { data: cleanData, updatedById: adminId },
      create: { key: 'site', data: cleanData, updatedById: adminId },
    });
    await (this.prisma as any).auditLog.create({
      data: {
        actorId: adminId,
        action: 'SITE_CONTENT_UPDATED',
        entityType: 'SiteContent',
        entityId: record.id,
      },
    });
    return { key: record.key, data: cleanData, updatedAt: record.updatedAt };
  }
}
