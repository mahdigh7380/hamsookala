import { BadRequestException, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../common/prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { UpdateRewardSettingsDto } from './dto/reward-settings.dto';

const ENABLED_KEY = 'rewards.30days.enabled';
const THRESHOLD_KEY = 'rewards.30days.threshold_toman';
const REWARD_KEY = 'rewards.30days.reward_toman';
const REWARD_TRANSACTION_TYPE = 'REWARD_30D_CREDIT';
const WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface RewardSettings {
  enabled: boolean;
  thresholdToman: string;
  rewardToman: string;
}

@Injectable()
export class RewardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
  ) {}

  private window(now = new Date()) {
    return {
      start: new Date(now.getTime() - WINDOW_DAYS * DAY_MS),
      end: now,
      days: WINDOW_DAYS,
    };
  }

  private amount(value: unknown, label: string): Decimal {
    try {
      const result = new Decimal(String(value ?? '0').replace(/,/g, ''));
      if (!result.isFinite() || result.isNegative()) throw new Error('invalid');
      return result;
    } catch {
      throw new BadRequestException(`${label} باید عدد مثبت یا صفر باشد`);
    }
  }

  private async readSettings(db: any = this.prisma): Promise<RewardSettings> {
    const records = await db.systemSetting.findMany({
      where: { key: { in: [ENABLED_KEY, THRESHOLD_KEY, REWARD_KEY] } },
    });
    const byKey = new Map<string, any>(records.map((record: any) => [record.key, record]));
    return {
      enabled: byKey.get(ENABLED_KEY)?.value === true,
      thresholdToman: String(byKey.get(THRESHOLD_KEY)?.value ?? '0'),
      rewardToman: String(byKey.get(REWARD_KEY)?.value ?? '0'),
    };
  }

  async getSettings(): Promise<RewardSettings & { windowDays: number }> {
    return { ...(await this.readSettings()), windowDays: WINDOW_DAYS };
  }

  async updateSettings(dto: UpdateRewardSettingsDto, adminId: string) {
    const threshold = this.amount(dto.thresholdToman, 'سقف خرید ۳۰ روزه');
    const reward = this.amount(dto.rewardToman, 'مبلغ جایزه');
    const settings = {
      enabled: Boolean(dto.enabled),
      thresholdToman: threshold.toFixed(0),
      rewardToman: reward.toFixed(0),
    };
    await this.prisma.$transaction(async (tx: any) => {
      const values = [
        { key: ENABLED_KEY, value: settings.enabled, group: 'rewards', description: 'فعال‌سازی طرح پاداش ۳۰ روزه' },
        { key: THRESHOLD_KEY, value: settings.thresholdToman, group: 'rewards', description: 'سقف مبلغ خرید در ۳۰ روز گذشته' },
        { key: REWARD_KEY, value: settings.rewardToman, group: 'rewards', description: 'اعتبار کیف پول جایزه ۳۰ روزه' },
      ];
      for (const setting of values) {
        await tx.systemSetting.upsert({
          where: { key: setting.key },
          update: { value: setting.value, updatedById: adminId },
          create: { ...setting, updatedById: adminId },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'REWARD_30D_SETTINGS_UPDATED',
          entityType: 'SystemSetting',
          entityId: ENABLED_KEY,
          afterData: settings,
        },
      });
    });
    return { ...settings, windowDays: WINDOW_DAYS };
  }

  private async summary(db: any, userId: string, settings: RewardSettings, now = new Date()) {
    const window = this.window(now);
    const orders = await db.order.findMany({
      where: {
        userId,
        status: 'COMPLETED',
        OR: [
          { deliveryConfirmedAt: { gte: window.start, lte: window.end } },
          // Older completed orders may not have deliveryConfirmedAt. In that
          // case updatedAt is the last known completion timestamp.
          { deliveryConfirmedAt: null, updatedAt: { gte: window.start, lte: window.end } },
        ],
      },
      include: {
        invoices: { select: { finalAmountToman: true } },
        items: { select: { lineTotalToman: true } },
      },
    });
    const orderTotal = orders.reduce((total: Decimal, order: any) => {
      const invoiceTotal = order.invoices.reduce((invoiceSum: Decimal, invoice: any) =>
        invoiceSum.plus(new Decimal(invoice.finalAmountToman.toString())), new Decimal(0));
      const itemTotal = order.items.reduce((itemSum: Decimal, item: any) =>
        itemSum.plus(new Decimal(item.lineTotalToman.toString())), new Decimal(0));
      return total.plus(order.invoices.length ? invoiceTotal : itemTotal);
    }, new Decimal(0));

    const latestReward = await db.ledgerTransaction.findFirst({
      where: { type: REWARD_TRANSACTION_TYPE, createdById: userId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true },
    });
    const claimedAt = latestReward?.createdAt ? new Date(latestReward.createdAt) : null;
    const claimed = Boolean(claimedAt && claimedAt.getTime() > window.start.getTime());
    const threshold = this.amount(settings.thresholdToman, 'سقف خرید');
    const reward = this.amount(settings.rewardToman, 'مبلغ جایزه');
    const eligible = settings.enabled && orderTotal.gt(0) && orderTotal.gte(threshold) && reward.gt(0);
    const idempotencyKey = `reward-30d:${userId}:${latestReward?.id || 'initial'}`;
    return {
      ...window,
      orderTotalToman: orderTotal.toFixed(0),
      thresholdToman: threshold.toFixed(0),
      rewardToman: reward.toFixed(0),
      enabled: settings.enabled,
      eligible,
      claimed,
      canClaim: eligible && !claimed,
      claimedAt,
      nextRewardAt: claimedAt ? new Date(claimedAt.getTime() + WINDOW_DAYS * DAY_MS) : null,
      idempotencyKey,
    };
  }

  async getMyReward(userId: string) {
    const settings = await this.readSettings();
    const result = await this.summary(this.prisma, userId, settings);
    return {
      windowDays: result.days,
      windowStart: result.start,
      windowEnd: result.end,
      enabled: result.enabled,
      eligible: result.eligible,
      claimed: result.claimed,
      canClaim: result.canClaim,
      claimedAt: result.claimedAt,
      nextRewardAt: result.nextRewardAt,
      orderTotalToman: result.orderTotalToman,
      thresholdToman: result.thresholdToman,
      rewardToman: result.rewardToman,
      remainingToThresholdToman: new Decimal(result.thresholdToman).minus(result.orderTotalToman).gt(0)
        ? new Decimal(result.thresholdToman).minus(result.orderTotalToman).toFixed(0)
        : '0',
    };
  }

  private isDuplicateReward(error: any): boolean {
    return error?.code === 'P2002' && String(error?.meta?.target || '').includes('idempotencyKey');
  }

  async evaluateAndCredit(userId: string) {
    try {
      return await this.prisma.$transaction(async (tx: any) => {
        const now = new Date();
        const settings = await this.readSettings(tx);
        const result = await this.summary(tx, userId, settings, now);
        if (!result.eligible || result.claimed) {
          return { ...result, credited: false };
        }

        let wallet = await tx.wallet.findUnique({ where: { userId } });
        if (!wallet) wallet = await tx.wallet.create({ data: { userId, cachedBalance: 0, creditLimit: 0 } });
        const reward = new Decimal(settings.rewardToman);
        const { deduplicated } = await this.ledger.postTransaction(tx, {
          idempotencyKey: result.idempotencyKey,
          type: REWARD_TRANSACTION_TYPE,
          description: `جایزه خرید ۳۰ روز گذشته همسوکالا`,
          referenceType: 'REWARD_30D',
          referenceId: userId,
          createdById: userId,
          entries: [
            { accountCode: 'CASH_CLEARING', direction: 'DEBIT', amount: reward },
            { walletId: wallet.id, accountCode: 'CUSTOMER_WALLET', direction: 'CREDIT', amount: reward },
          ],
        });
        if (deduplicated) return { ...result, credited: false, claimed: true, canClaim: false };

        const newBalance = new Decimal(wallet.cachedBalance.toString()).plus(reward);
        await tx.wallet.update({ where: { id: wallet.id }, data: { cachedBalance: newBalance.toFixed(0) } });
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: 'REWARD_30D_CREDITED',
            entityType: 'Wallet',
            entityId: wallet.id,
            afterData: { amountToman: reward.toFixed(0), windowDays: WINDOW_DAYS },
          },
        });
        return {
          ...result,
          credited: true,
          claimed: true,
          canClaim: false,
          claimedAt: now,
          nextRewardAt: new Date(now.getTime() + WINDOW_DAYS * DAY_MS),
          creditedAmountToman: reward.toFixed(0),
        };
      });
    } catch (error) {
      // The unique idempotency key closes the race between two simultaneous
      // evaluate requests. Return the already-credited state instead of a 500.
      if (this.isDuplicateReward(error)) {
        return { ...(await this.getMyReward(userId)), credited: false, claimed: true };
      }
      throw error;
    }
  }
}
