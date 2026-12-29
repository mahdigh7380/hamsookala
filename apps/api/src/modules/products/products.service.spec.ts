import Decimal from 'decimal.js';
import { ProductsService } from './products.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PricingEngineService } from '../pricing/pricing-engine.service';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';

describe('ProductsService price visibility', () => {
  const product = {
    id: 'p1', sku: '1446', slug: '1446', name: 'کابل S23 ORG',
    description: 'طول ۱.۸ متر\nقیمت: 432,000 تومان',
    categoryId: 'cable',
    category: { id: 'cable', name: 'کابل', slug: 'cable', parentId: null },
    aedBasePrice: new Decimal('5.5293'),
    cashPriceToman: new Decimal('376000'),
    chequePriceToman: new Decimal('432000'),
    stockQuantity: 10, isAvailable: true, isActive: true, isFeatured: false,
    attributes: { 'طول': '۱.۸ متر', cashPriceToman: '999999' },
    features: ['کیفیت عالی', 'قیمت 376,000 تومان'],
    variants: [{ id: 'v1', label: 'استاندارد', priceToman: 376000, nested: { aedBasePrice: '5.5293' } }],
    images: [{ url: '/products/excel/1446-6.webp' }],
    createdAt: new Date('2026-01-01'),
  };
  const cableCategory = {
    id: 'cable', name: 'کابل', slug: 'cable', parentId: null,
    description: null, imageUrl: null, isActive: true, sortOrder: 1,
  };
  const otherCategory = {
    id: 'other', name: 'متفرقه', slug: 'other', parentId: null,
    description: null, imageUrl: null, isActive: true, sortOrder: 2,
  };
  const prisma: any = {
    product: {
      findFirst: jest.fn().mockResolvedValue(product),
      findMany: jest.fn().mockResolvedValue([product]),
    },
    category: { findMany: jest.fn().mockResolvedValue([cableCategory, otherCategory]) },
  };
  const pricing: any = {
    calculateForCustomer: jest.fn().mockReturnValue({ cashPriceToman: '376000', chequePriceToman: '432000', currency: 'TOMAN', priceLevel: 'LEVEL_1' }),
  };
  const exchangeRate: any = {
    getCurrentRate: jest.fn().mockResolvedValue({ rate: new Decimal('78129'), source: 'MANUAL', updatedAt: new Date() }),
  };
  const service = new ProductsService(prisma as PrismaService, pricing as PricingEngineService, exchangeRate as ExchangeRateService);

  beforeEach(() => jest.clearAllMocks());

  it.each([undefined, { id: 'u1', status: 'PENDING', priceLevel: 'LEVEL_3' }])('does not expose any price to guest/pending user %#', async (user: any) => {
    const result: any = await service.getProduct('1446', user);
    const payload = JSON.stringify(result);
    expect(result.pricesVisible).toBe(false);
    expect(result.cashPriceToman).toBeUndefined();
    expect(result.chequePriceToman).toBeUndefined();
    expect(payload).not.toContain('aedBasePrice');
    expect(payload).not.toContain('5.5293');
    expect(payload).not.toContain('432000');
    expect(payload).not.toContain('376000');
    expect(payload).not.toContain('999999');
    expect(result.variants[0].priceToman).toBeUndefined();
    expect(result.attributes.cashPriceToman).toBeUndefined();
  });

  it('returns calculated customer prices only to an approved account', async () => {
    const result: any = await service.getProduct('1446', { id: 'u1', status: 'APPROVED', priceLevel: 'LEVEL_1' } as any);
    expect(result.pricesVisible).toBe(true);
    expect(result.cashPriceToman).toBe(376000);
    expect(result.chequePriceToman).toBe(432000);
    expect(JSON.stringify(result)).not.toContain('aedBasePrice');
    expect(pricing.calculateForCustomer).toHaveBeenCalled();
  });

  it.each(['categorySlug', 'cat', 'category'])('accepts the %s catalog filter', async (key) => {
    const result: any = await service.listCatalog(undefined, { [key]: 'cable' });
    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].sku).toBe('1446');
  });
});
