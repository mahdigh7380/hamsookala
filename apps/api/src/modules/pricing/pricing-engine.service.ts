import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { FINANCIAL_DEFAULTS, PriceLevel } from '@hamsookala/shared';
import { RoundingModeType, RoundingPolicyService } from './rounding-policy.service';

export interface CustomerPriceResult {
  chequePriceToman: string;
  cashPriceToman: string;
  priceLevel: PriceLevel;
  currency: 'TOMAN';
}

export interface InternalPriceResult extends CustomerPriceResult {
  aedBasePrice: string;
  exchangeRate: string;
  baseChequePriceToman: string;
  baseCashPriceToman: string;
}

/**
 * Apply a product offer to an already calculated customer price. Keeping this
 * separate from the base-price calculation lets catalog display and checkout
 * use exactly the same rounding rule, including explicit Excel/variant prices.
 */
export function applyDiscountPercent(value: Decimal.Value, percent: unknown): Decimal {
  const discount = Number(percent ?? 0);
  if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
    throw new Error('Discount percent must be between 0 and 100');
  }
  return new Decimal(value)
    .mul(new Decimal(100).minus(discount))
    .div(100)
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
}

@Injectable()
export class PricingEngineService {
  constructor(private readonly roundingPolicy: RoundingPolicyService) {}

  private getLevelDivisor(level: PriceLevel): Decimal {
    switch (level) {
      case PriceLevel.LEVEL_1:
        return new Decimal(FINANCIAL_DEFAULTS.LEVEL_1_DIVISOR);
      case PriceLevel.LEVEL_2:
        return new Decimal(FINANCIAL_DEFAULTS.LEVEL_2_DIVISOR);
      case PriceLevel.LEVEL_3:
      default:
        return new Decimal(FINANCIAL_DEFAULTS.LEVEL_3_DIVISOR);
    }
  }

  calculateInternal(
    aedPrice: Decimal.Value,
    exchangeRate: Decimal.Value,
    level: PriceLevel,
    options?: { step?: number; mode?: RoundingModeType },
  ): InternalPriceResult {
    const aed = new Decimal(aedPrice);
    const rate = new Decimal(exchangeRate);
    const cashDivisor = new Decimal(FINANCIAL_DEFAULTS.CASH_DIVISOR);
    const levelDivisor = this.getLevelDivisor(level);
    const step = options?.step ?? FINANCIAL_DEFAULTS.ROUNDING_STEP_TOMAN;
    const mode = options?.mode ?? 'ROUND_HALF_UP';

    const baseCheque = aed.mul(rate);
    const baseCash = baseCheque.div(cashDivisor);

    const chequeFinal = this.roundingPolicy.roundToman(
      baseCheque.div(levelDivisor),
      step,
      mode,
    );
    const cashFinal = this.roundingPolicy.roundToman(
      baseCash.div(levelDivisor),
      step,
      mode,
    );

    return {
      aedBasePrice: aed.toFixed(6),
      exchangeRate: rate.toFixed(4),
      baseChequePriceToman: baseCheque.toFixed(0),
      baseCashPriceToman: baseCash.toFixed(0),
      chequePriceToman: chequeFinal.toFixed(0),
      cashPriceToman: cashFinal.toFixed(0),
      priceLevel: level,
      currency: 'TOMAN',
    };
  }

  calculateForCustomer(
    aedPrice: Decimal.Value,
    exchangeRate: Decimal.Value,
    level: PriceLevel,
    options?: { step?: number; mode?: RoundingModeType },
  ): CustomerPriceResult {
    const full = this.calculateInternal(aedPrice, exchangeRate, level, options);
    return {
      chequePriceToman: full.chequePriceToman,
      cashPriceToman: full.cashPriceToman,
      priceLevel: full.priceLevel,
      currency: full.currency,
    };
  }

  calculateWalletChargeFromCheque(chequeAmountToman: Decimal.Value): Decimal {
    return new Decimal(chequeAmountToman)
      .div(FINANCIAL_DEFAULTS.CHEQUE_WALLET_DIVISOR)
      .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  }

  calculateCashShortfall(remainingChequeBasisToman: Decimal.Value): Decimal {
    return new Decimal(remainingChequeBasisToman)
      .div(FINANCIAL_DEFAULTS.CASH_DIVISOR)
      .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  }
}
