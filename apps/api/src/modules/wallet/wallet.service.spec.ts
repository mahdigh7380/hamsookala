import { BadRequestException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { LedgerService } from '../ledger/ledger.service';
import { PricingEngineService } from '../pricing/pricing-engine.service';
import { RoundingPolicyService } from '../pricing/rounding-policy.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('WalletService', () => {
  const pricing = new PricingEngineService(new RoundingPolicyService());

  function buildMockPrisma(balance: string, creditLimit: string) {
    const wallet = { id: 'w-1', userId: 'u-1', cachedBalance: balance, creditLimit };
    const tx = {
      wallet: {
        findUnique: jest.fn().mockResolvedValue(wallet),
        create: jest.fn().mockResolvedValue(wallet),
        update: jest.fn().mockImplementation(({ data }: any) =>
          Promise.resolve({ ...wallet, ...data }),
        ),
      },
      ledgerTransaction: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }: any) =>
          Promise.resolve({ id: 'tx-1', ...data }),
        ),
      },
      auditLog: {
        create: jest.fn().mockResolvedValue({}),
      },
    };
    return {
      $transaction: jest.fn((cb: any) => cb(tx)),
      tx,
    };
  }

  it('should credit cheque wallet charge using ÷ 1.12 formula', async () => {
    const mock = buildMockPrisma('0', '0');
    const ledger = new LedgerService(mock as unknown as PrismaService);
    const service = new WalletService(mock as unknown as PrismaService, ledger, pricing);

    const res: any = await service.chargeCheque('u-1', '11200000', 'chg-1', 'admin-1');
    expect(res.creditedAmountToman).toBe('10000000');
    expect(res.wallet.cachedBalance).toBe('10000000');
  });

  it('should allow purchase up to exact negative credit limit (-20,000,000)', async () => {
    const mock = buildMockPrisma('0', '20000000');
    const ledger = new LedgerService(mock as unknown as PrismaService);
    const service = new WalletService(mock as unknown as PrismaService, ledger, pricing);

    const res: any = await service.debitForPurchase('u-1', '20000000', 'inv-1', 'pay-1', 'u-1');
    expect(res.wallet.cachedBalance).toBe('-20000000');
  });

  it('should block purchase exceeding negative credit limit by even 1,000 Toman', async () => {
    const mock = buildMockPrisma('0', '20000000');
    const ledger = new LedgerService(mock as unknown as PrismaService);
    const service = new WalletService(mock as unknown as PrismaService, ledger, pricing);

    await expect(
      service.debitForPurchase('u-1', '20001000', 'inv-2', 'pay-2', 'u-1'),
    ).rejects.toThrow(BadRequestException);
  });
});
