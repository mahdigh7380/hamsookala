import { RewardService } from './reward.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';

describe('RewardService rolling 30-day window', () => {
  const now = new Date('2026-12-31T12:00:00.000Z');
  let prisma: any;
  let tx: any;
  let ledger: any;
  let service: RewardService;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);
    const settings = [
      { key: 'rewards.30days.enabled', value: true },
      { key: 'rewards.30days.threshold_toman', value: '100000' },
      { key: 'rewards.30days.reward_toman', value: '5000' },
    ];
    const orders = [{
      invoices: [{ finalAmountToman: '75000' }, { finalAmountToman: '75000' }],
      items: [],
    }];
    tx = {
      systemSetting: { findMany: jest.fn().mockResolvedValue(settings) },
      order: { findMany: jest.fn().mockResolvedValue(orders) },
      ledgerTransaction: { findFirst: jest.fn().mockResolvedValue(null) },
      wallet: {
        findUnique: jest.fn().mockResolvedValue({ id: 'wallet-1', userId: 'user-1', cachedBalance: '10000' }),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    prisma = {
      ...tx,
      $transaction: jest.fn((callback: any) => callback(tx)),
    };
    ledger = { postTransaction: jest.fn().mockResolvedValue({ deduplicated: false }) };
    service = new RewardService(prisma as PrismaService, ledger as LedgerService);
  });

  afterEach(() => jest.useRealTimers());

  it('calculates purchases from the last 30 days rather than a calendar month', async () => {
    const result = await service.getMyReward('user-1');
    const query = prisma.order.findMany.mock.calls[0][0];
    const expectedStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    expect(query.where.OR[0].deliveryConfirmedAt.gte).toEqual(expectedStart);
    expect(query.where.OR[0].deliveryConfirmedAt.lte).toEqual(now);
    expect(result.windowDays).toBe(30);
    expect(result.orderTotalToman).toBe('150000');
    expect(result.canClaim).toBe(true);
  });

  it('does not allow another reward during the current 30-day reward cycle', async () => {
    tx.ledgerTransaction.findFirst.mockResolvedValue({
      id: 'reward-1',
      createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
    });

    const result = await service.getMyReward('user-1');
    expect(result.claimed).toBe(true);
    expect(result.canClaim).toBe(false);
    expect(result.nextRewardAt).toEqual(new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000));
  });

  it('credits the wallet once and records an idempotent ledger transaction', async () => {
    const result = await service.evaluateAndCredit('user-1');

    expect(result).toMatchObject({ credited: true, creditedAmountToman: '5000' });
    expect(ledger.postTransaction).toHaveBeenCalledWith(tx, expect.objectContaining({
      type: 'REWARD_30D_CREDIT',
      idempotencyKey: 'reward-30d:user-1:initial',
    }));
    expect(tx.wallet.update).toHaveBeenCalledWith({
      where: { id: 'wallet-1' },
      data: { cachedBalance: '15000' },
    });
    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
