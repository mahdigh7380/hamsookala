import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { FINANCIAL_DEFAULTS } from '@hamsookala/shared';

export interface CommissionCalculationInput {
  invoiceId: string;
  sourceUserId: string;
  finalInvoiceAmountToman: Decimal.Value;
  level1ReferrerId: string | null;
  level2ReferrerId: string | null;
}

export interface ComputedCommissionEntry {
  invoiceId: string;
  sourceUserId: string;
  beneficiaryId: string;
  level: 1 | 2;
  type: 'EARNED' | 'REVERSAL';
  baseAmount: string;
  rate: string;
  amount: string;
}

@Injectable()
export class CommissionService {
  calculateEarnedCommissions(
    input: CommissionCalculationInput,
  ): ComputedCommissionEntry[] {
    const base = new Decimal(input.finalInvoiceAmountToman);
    if (base.lte(0)) return [];

    const entries: ComputedCommissionEntry[] = [];

    if (input.level1ReferrerId) {
      const rate1 = new Decimal(FINANCIAL_DEFAULTS.COMMISSION_LEVEL_1_RATE);
      entries.push({
        invoiceId: input.invoiceId,
        sourceUserId: input.sourceUserId,
        beneficiaryId: input.level1ReferrerId,
        level: 1,
        type: 'EARNED',
        baseAmount: base.toFixed(0),
        rate: rate1.toFixed(4),
        amount: base.mul(rate1).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0),
      });
    }

    if (input.level2ReferrerId) {
      const rate2 = new Decimal(FINANCIAL_DEFAULTS.COMMISSION_LEVEL_2_RATE);
      entries.push({
        invoiceId: input.invoiceId,
        sourceUserId: input.sourceUserId,
        beneficiaryId: input.level2ReferrerId,
        level: 2,
        type: 'EARNED',
        baseAmount: base.toFixed(0),
        rate: rate2.toFixed(4),
        amount: base.mul(rate2).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0),
      });
    }

    return entries;
  }

  buildReversalEntries(
    originalEntries: ComputedCommissionEntry[],
    returnedAmountToman?: Decimal.Value,
  ): ComputedCommissionEntry[] {
    return originalEntries.map((entry) => {
      const base = returnedAmountToman
        ? new Decimal(returnedAmountToman)
        : new Decimal(entry.baseAmount);
      const rate = new Decimal(entry.rate);
      const reversalAmount = base
        .mul(rate)
        .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);

      return {
        invoiceId: entry.invoiceId,
        sourceUserId: entry.sourceUserId,
        beneficiaryId: entry.beneficiaryId,
        level: entry.level,
        type: 'REVERSAL',
        baseAmount: base.toFixed(0),
        rate: entry.rate,
        amount: reversalAmount.neg().toFixed(0),
      };
    });
  }
}
