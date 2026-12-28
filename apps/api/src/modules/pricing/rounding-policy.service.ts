import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';

export type RoundingModeType = 'ROUND_HALF_UP' | 'CEIL';

@Injectable()
export class RoundingPolicyService {
  roundToman(
    amount: Decimal.Value,
    step: number = 1000,
    mode: RoundingModeType = 'ROUND_HALF_UP',
  ): Decimal {
    const value = new Decimal(amount);
    const stepDec = new Decimal(step);
    const decimalMode =
      mode === 'CEIL' ? Decimal.ROUND_CEIL : Decimal.ROUND_HALF_UP;
    return value
      .div(stepDec)
      .toDecimalPlaces(0, decimalMode)
      .mul(stepDec);
  }
}
