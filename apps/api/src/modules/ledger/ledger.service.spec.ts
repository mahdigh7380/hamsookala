import { BadRequestException } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('LedgerService', () => {
  const service = new LedgerService({} as PrismaService);

  it('should reject unbalanced double-entry transactions', () => {
    expect(() =>
      service.assertBalanced([
        { accountCode: 'CASH_CLEARING', direction: 'DEBIT', amount: '1000000' },
        { accountCode: 'CUSTOMER_WALLET', direction: 'CREDIT', amount: '900000' },
      ]),
    ).toThrow(BadRequestException);
  });

  it('should accept balanced double-entry transactions', () => {
    expect(() =>
      service.assertBalanced([
        { accountCode: 'CASH_CLEARING', direction: 'DEBIT', amount: '1000000' },
        { accountCode: 'CUSTOMER_WALLET', direction: 'CREDIT', amount: '1000000' },
      ]),
    ).not.toThrow();
  });

  it('should deduplicate transaction by idempotencyKey', async () => {
    const existing = { id: 'tx-1', idempotencyKey: 'key-1', entries: [] };
    const txClient = {
      ledgerTransaction: {
        findUnique: jest.fn().mockResolvedValue(existing),
        create: jest.fn(),
      },
    };
    const res = await service.postTransaction(txClient, {
      idempotencyKey: 'key-1',
      type: 'WALLET_CHARGE_CASH',
      description: 'تست',
      entries: [
        { accountCode: 'CASH_CLEARING', direction: 'DEBIT', amount: '500000' },
        { accountCode: 'CUSTOMER_WALLET', direction: 'CREDIT', amount: '500000' },
      ],
    });
    expect(res.deduplicated).toBe(true);
    expect(txClient.ledgerTransaction.create).not.toHaveBeenCalled();
  });
});
