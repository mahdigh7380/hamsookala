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

  it('keeps deal metadata public without leaking regular or discounted prices to guests', async () => {
    prisma.product.findFirst.mockResolvedValueOnce({ ...product, amazingDiscountPercent: 15 });
    const result: any = await service.getProduct('1446');
    const payload = JSON.stringify(result);
    expect(result.categoryId).toBe('cable');
    expect(result.amazingDiscountPercent).toBe(15);
    expect(result.isAmazing).toBe(true);
    expect(result.pricesVisible).toBe(false);
    expect(payload).not.toContain('originalCashPriceToman');
    expect(payload).not.toContain('319600');
    expect(payload).not.toContain('367200');
  });

  it('returns discounted customer prices and variant prices to approved accounts', async () => {
    prisma.product.findFirst.mockResolvedValueOnce({ ...product, amazingDiscountPercent: 15 });
    const result: any = await service.getProduct('1446', { id: 'u1', status: 'APPROVED', priceLevel: 'LEVEL_1' } as any);
    expect(result.cashPriceToman).toBe(319600);
    expect(result.chequePriceToman).toBe(367200);
    expect(result.originalCashPriceToman).toBe(376000);
    expect(result.originalChequePriceToman).toBe(432000);
    expect(result.variants[0].priceToman).toBe(319600);
  });

  it('filters only positively discounted products for amazing products', async () => {
    prisma.product.findMany.mockResolvedValueOnce([{ ...product, amazingDiscountPercent: 15 }]);
    const selected = await service.listCatalog(undefined, { amazing: 'true' });
    expect(selected.total).toBe(1);
    expect(selected.items[0].amazingDiscountPercent).toBe(15);

    prisma.product.findMany.mockResolvedValueOnce([product]);
    const empty = await service.listCatalog(undefined, { amazing: 'true' });
    expect(empty.total).toBe(0);
    expect(empty.items).toHaveLength(0);
  });

  it('excludes products from inactive categories and queries only available products', async () => {
    prisma.product.findMany.mockResolvedValueOnce([
      product,
      { ...product, id: 'hidden', category: { ...cableCategory, isActive: false } },
    ]);
    const result = await service.listCatalog(undefined, {});
    expect(result.total).toBe(1);
    expect(result.items.map((item) => item.id)).toEqual(['p1']);
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ isAvailable: true, isActive: true, deletedAt: null }),
    }));
  });

  it('counts visible descendant products in parent category navigation', async () => {
    const parent = { ...cableCategory, id: 'parent', slug: 'parent' };
    const child = { ...otherCategory, id: 'child', slug: 'child', parentId: 'parent' };
    prisma.category.findMany.mockResolvedValueOnce([parent, child]);
    prisma.product.findMany.mockResolvedValueOnce([{ categoryId: 'child' }]);
    const result = await service.listCategories();
    expect(result.map((category) => category.productCount)).toEqual([1, 1]);
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ isAvailable: true, isActive: true, deletedAt: null }),
    }));
  });
});
