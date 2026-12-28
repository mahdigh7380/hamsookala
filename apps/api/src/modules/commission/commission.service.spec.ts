import { CommissionService } from './commission.service';

describe('CommissionService', () => {
  const service = new CommissionService();

  it('should compute 5% for level 1 and 3% for level 2 using Decimal.js', () => {
    const entries = service.calculateEarnedCommissions({
      invoiceId: 'inv-1',
      sourceUserId: 'cust-1',
      finalInvoiceAmountToman: '10000000',
      level1ReferrerId: 'ref-1',
      level2ReferrerId: 'ref-2',
    });

    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      beneficiaryId: 'ref-1',
      level: 1,
      type: 'EARNED',
      rate: '0.0500',
      amount: '500000',
    });
    expect(entries[1]).toMatchObject({
      beneficiaryId: 'ref-2',
      level: 2,
      type: 'EARNED',
      rate: '0.0300',
      amount: '300000',
    });
  });

  it('should compute negative REVERSAL entries for partial returns without mutating originals', () => {
    const earned = service.calculateEarnedCommissions({
      invoiceId: 'inv-2',
      sourceUserId: 'cust-1',
      finalInvoiceAmountToman: '10000000',
      level1ReferrerId: 'ref-1',
      level2ReferrerId: null,
    });
    const reversals = service.buildReversalEntries(earned, '4000000');

    expect(earned[0].amount).toBe('500000');
    expect(reversals[0]).toMatchObject({
      beneficiaryId: 'ref-1',
      level: 1,
      type: 'REVERSAL',
      amount: '-200000',
    });
  });
});
