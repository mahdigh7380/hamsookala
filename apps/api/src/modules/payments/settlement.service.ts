import { Injectable, BadRequestException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { FINANCIAL_DEFAULTS } from '@hamsookala/shared';
import { PricingEngineService } from '../pricing/pricing-engine.service';

export interface CombinedSettlementResult {
  status: 'EXACT' | 'OVERPAID' | 'UNDERPAID';
  invoiceAmountToman: string;
  totalChequesToman: string;
  excessChequeToman: string;
  walletCreditFromExcessToman: string;
  remainingChequeBasisToman: string;
  cashPayableForShortfallToman: string;
}

@Injectable()
export class SettlementService {
  constructor(private readonly pricing: PricingEngineService) {}

  /**
   * Cheque due date must be on/after invoice issue date and at most 100 days later.
   */
  assertValidChequeDueDate(invoiceDate: Date, dueDate: Date) {
    const diffMs = dueDate.getTime() - invoiceDate.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      throw new BadRequestException('تاریخ سررسید چک نمی‌تواند قبل از تاریخ صدور فاکتور باشد');
    }
    if (diffDays > FINANCIAL_DEFAULTS.MAX_CHEQUE_DAYS) {
      throw new BadRequestException(
        `تاریخ سررسید چک حداکثر می‌تواند ${FINANCIAL_DEFAULTS.MAX_CHEQUE_DAYS} روز پس از صدور فاکتور باشد`,
      );
    }
  }

  /**
   * Calculates combined cheque settlement:
   * - Overpaid: excess ÷ 1.12 credited to wallet
   * - Underpaid: remaining ÷ 1.15 payable in cash (or remaining from wallet)
   */
  calculateCombinedChequeSettlement(
    invoiceAmountToman: Decimal.Value,
    chequeAmountsToman: Decimal.Value[],
  ): CombinedSettlementResult {
    const invoice = new Decimal(invoiceAmountToman);
    if (invoice.lte(0)) {
      throw new BadRequestException('مبلغ فاکتور باید بزرگ‌تر از صفر باشد');
    }

    const totalCheques = chequeAmountsToman.reduce<Decimal>(
      (acc, val) => acc.plus(new Decimal(val)),
      new Decimal(0),
    );

    if (totalCheques.gt(invoice)) {
      const excess = totalCheques.minus(invoice);
      const walletCredit = this.pricing.calculateWalletChargeFromCheque(excess);
      return {
        status: 'OVERPAID',
        invoiceAmountToman: invoice.toFixed(0),
        totalChequesToman: totalCheques.toFixed(0),
        excessChequeToman: excess.toFixed(0),
        walletCreditFromExcessToman: walletCredit.toFixed(0),
        remainingChequeBasisToman: '0',
        cashPayableForShortfallToman: '0',
      };
    }

    if (totalCheques.lt(invoice)) {
      const remaining = invoice.minus(totalCheques);
      const cashShortfall = this.pricing.calculateCashShortfall(remaining);
      return {
        status: 'UNDERPAID',
        invoiceAmountToman: invoice.toFixed(0),
        totalChequesToman: totalCheques.toFixed(0),
        excessChequeToman: '0',
        walletCreditFromExcessToman: '0',
        remainingChequeBasisToman: remaining.toFixed(0),
        cashPayableForShortfallToman: cashShortfall.toFixed(0),
      };
    }

    return {
      status: 'EXACT',
      invoiceAmountToman: invoice.toFixed(0),
      totalChequesToman: totalCheques.toFixed(0),
      excessChequeToman: '0',
      walletCreditFromExcessToman: '0',
      remainingChequeBasisToman: '0',
      cashPayableForShortfallToman: '0',
    };
  }
}
