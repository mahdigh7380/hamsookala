import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ExchangeRateProvider } from './exchange-rate.provider';

@Injectable()
export class ExchangeRateService {
  private readonly logger = new Logger(ExchangeRateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: ExchangeRateProvider,
  ) {}

  async getCurrentRate(): Promise<{ rate: Decimal; source: string; updatedAt: Date } | null> {
    const latest = await this.prisma.exchangeRate.findFirst({
      where: { pair: 'AED_TOMAN', status: 'SUCCESS' },
      orderBy: { createdAt: 'desc' },
    });
    if (!latest) return null;
    return {
      rate: new Decimal(latest.rate.toString()),
      source: latest.source,
      updatedAt: latest.createdAt,
    };
  }

  async getHistory(limit = 50) {
    return this.prisma.exchangeRate.findMany({
      where: { pair: 'AED_TOMAN' },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async setManualRate(rate: Decimal.Value, adminId: string) {
    const dec = new Decimal(rate);
    if (dec.lte(0)) {
      throw new BadRequestException('نرخ درهم باید بزرگ‌تر از صفر باشد');
    }

    const record = await this.prisma.$transaction(async (tx: any) => {
      const created = await tx.exchangeRate.create({
        data: {
          pair: 'AED_TOMAN',
          rate: dec.toFixed(4),
          source: 'MANUAL',
          status: 'SUCCESS',
          fetchedById: adminId,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'EXCHANGE_RATE_MANUAL_SET',
          entityType: 'ExchangeRate',
          entityId: created.id,
          afterData: { rate: dec.toFixed(4) },
        },
      });
      return created;
    });

    return record;
  }

  async syncFromProvider(triggeredById?: string) {
    const result = await this.provider.fetchAedToToman();
    if (result.ok && result.rateToman) {
      return this.prisma.exchangeRate.create({
        data: {
          pair: 'AED_TOMAN',
          rate: result.rateToman.toFixed(4),
          source: result.source,
          status: 'SUCCESS',
          fetchedById: triggeredById,
        },
      });
    }

    this.logger.warn(`Failed to fetch AED rate from ${result.source}: ${result.error}`);

    const lastValid = await this.getCurrentRate();
    await this.prisma.exchangeRate.create({
      data: {
        pair: 'AED_TOMAN',
        rate: lastValid ? lastValid.rate.toFixed(4) : '0',
        source: result.source,
        status: 'FAILED',
        errorMsg: result.error,
        fetchedById: triggeredById,
      },
    });

    return {
      status: 'FAILED',
      error: result.error,
      keptLastValidRate: lastValid ? lastValid.rate.toFixed(4) : null,
    };
  }
}
