import { PriceLevel } from '@hamsookala/shared';
import { applyDiscountPercent, PricingEngineService } from './pricing-engine.service';
import { RoundingPolicyService } from './rounding-policy.service';

describe('PricingEngineService', () => {
  const rounding = new RoundingPolicyService();
  const engine = new PricingEngineService(rounding);

  it('should round to nearest 1,000 Toman using ROUND_HALF_UP by default', () => {
    expect(rounding.roundToman('375652.17').toFixed(0)).toBe('376000');
    expect(rounding.roundToman('375499').toFixed(0)).toBe('375000');
    expect(rounding.roundToman('375500').toFixed(0)).toBe('376000');
  });

  it('should calculate LEVEL_3 prices matching real price_list.xlsx sample (SKU 1446)', () => {
    // SKU 1446: aed = 5.52930056710775, implied rate ≈ 78,129 -> cheque 432,000, cash 376,000
    const res = engine.calculateForCustomer(
      '5.52930056710775',
      '78129',
      PriceLevel.LEVEL_3,
    );
    expect(res.chequePriceToman).toBe('432000');
    expect(res.cashPriceToman).toBe('376000');
    expect((res as any).aedBasePrice).toBeUndefined();
  });

  it('should apply LEVEL_1 (÷1.2) and LEVEL_2 (÷1.1) accurately', () => {
    const l3 = engine.calculateForCustomer('10', '60000', PriceLevel.LEVEL_3);
    const l2 = engine.calculateForCustomer('10', '60000', PriceLevel.LEVEL_2);
    const l1 = engine.calculateForCustomer('10', '60000', PriceLevel.LEVEL_1);

    expect(l3.chequePriceToman).toBe('600000');
    expect(l3.cashPriceToman).toBe('522000'); // 600000 / 1.15 = 521739 -> 522000

    expect(l2.chequePriceToman).toBe('545000'); // 600000 / 1.1 = 545454 -> 545000
    expect(l2.cashPriceToman).toBe('474000'); // 521739 / 1.1 = 474308 -> 474000

    expect(l1.chequePriceToman).toBe('500000'); // 600000 / 1.2 = 500000
    expect(l1.cashPriceToman).toBe('435000'); // 521739 / 1.2 = 434782 -> 435000
  });

  it('should never expose aedBasePrice in customer response', () => {
    const customerView = engine.calculateForCustomer('12.5', '70000', PriceLevel.LEVEL_2);
    expect(Object.keys(customerView)).toEqual([
      'chequePriceToman',
      'cashPriceToman',
      'priceLevel',
      'currency',
    ]);
  });

  it('applies an amazing-products discount with deterministic rounding', () => {
    expect(applyDiscountPercent('432000', 15).toFixed(0)).toBe('367200');
    expect(applyDiscountPercent('376000', 15).toFixed(0)).toBe('319600');
    expect(applyDiscountPercent('1001', 50).toFixed(0)).toBe('501');
    expect(applyDiscountPercent('1000', 0).toFixed(0)).toBe('1000');
    expect(() => applyDiscountPercent('1000', 101)).toThrow();
  });

  it('should calculate cheque wallet charge (÷1.12) and cash shortfall (÷1.15)', () => {
    expect(engine.calculateWalletChargeFromCheque('11200000').toFixed(0)).toBe('10000000');
    expect(engine.calculateCashShortfall('11500000').toFixed(0)).toBe('10000000');
  });
});
