import { BadRequestException } from '@nestjs/common';
import { SettlementService } from './settlement.service';
import { PricingEngineService } from '../pricing/pricing-engine.service';
import { RoundingPolicyService } from '../pricing/rounding-policy.service';

describe('SettlementService', () => {
  const pricing = new PricingEngineService(new RoundingPolicyService());
  const service = new SettlementService(pricing);

  it('should accept cheque due date within 100 days and reject 101 days', () => {
    const invoiceDate = new Date('2026-01-01T00:00:00Z');
    const day100 = new Date('2026-04-11T00:00:00Z'); // 100 days
    const day101 = new Date('2026-04-12T00:00:00Z'); // 101 days

    expect(() => service.assertValidChequeDueDate(invoiceDate, day100)).not.toThrow();
    expect(() => service.assertValidChequeDueDate(invoiceDate, day101)).toThrow(
      BadRequestException,
    );
  });

  it('should calculate wallet credit (excess ÷ 1.12) when cheques exceed invoice', () => {
    const res = service.calculateCombinedChequeSettlement('10000000', [
      '15000000',
      '6200000',
    ]);
    // Total = 21,200,000 -> excess = 11,200,000 -> wallet credit = 10,000,000
    expect(res.status).toBe('OVERPAID');
    expect(res.excessChequeToman).toBe('11200000');
    expect(res.walletCreditFromExcessToman).toBe('10000000');
  });

  it('should calculate cash shortfall (remaining ÷ 1.15) when cheques are less than invoice', () => {
    const res = service.calculateCombinedChequeSettlement('21500000', ['10000000']);
    // Remaining = 11,500,000 -> cash shortfall = 10,000,000
    expect(res.status).toBe('UNDERPAID');
    expect(res.remainingChequeBasisToman).toBe('11500000');
    expect(res.cashPayableForShortfallToman).toBe('10000000');
  });
});
