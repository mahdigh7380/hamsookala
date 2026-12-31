import Decimal from 'decimal.js';
import { BadRequestException } from '@nestjs/common';
import { OrderWorkflowService } from './order-workflow.service';

describe('OrderWorkflowService amazing-product pricing', () => {
  const product = {
    id: 'product-1',
    sku: 'SKU-1',
    name: 'محصول آزمایشی',
    aedBasePrice: new Decimal('10'),
    cashPriceToman: new Decimal('1000'),
    chequePriceToman: new Decimal('1200'),
    amazingDiscountPercent: 15,
    variants: [],
    category: { isActive: true },
  };
  const prisma: any = { product: { findFirst: jest.fn() } };
  const pricing: any = {
    calculateForCustomer: jest.fn().mockReturnValue({ cashPriceToman: '1000', chequePriceToman: '1200' }),
  };
  const service = new OrderWorkflowService(
    prisma,
    pricing,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
  );
  const user: any = { id: 'user-1', status: 'APPROVED', priceLevel: 'LEVEL_3' };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.product.findFirst.mockResolvedValue(product);
  });

  it('applies the offer to the checkout unit price and line total', async () => {
    const items = await (service as any).priceItems(
      user,
      [{ modelId: 'product-1', quantity: 2 }],
      new Decimal('60000'),
      'CASH',
    );
    expect(items[0].unitPriceToman).toBe('850');
    expect(items[0].lineTotalToman).toBe('1700');
  });

  it('applies the offer to an explicit variant price', async () => {
    prisma.product.findFirst.mockResolvedValue({
      ...product,
      variants: [{ id: 'variant-1', label: 'ویژه', cashPriceToman: 1000 }],
    });
    const items = await (service as any).priceItems(
      user,
      [{ modelId: 'product-1', variantId: 'variant-1', quantity: 1 }],
      new Decimal('60000'),
      'CASH',
    );
    expect(items[0].unitPriceToman).toBe('850');
  });

  it('rejects a product from an inactive category even when its id is known', async () => {
    prisma.product.findFirst.mockResolvedValue({ ...product, category: { isActive: false } });
    await expect((service as any).priceItems(
      user,
      [{ modelId: 'product-1', quantity: 1 }],
      new Decimal('60000'),
      'CASH',
    )).rejects.toBeInstanceOf(BadRequestException);
  });
});
