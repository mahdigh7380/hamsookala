import { OrderIntakeService } from './order-intake.service';
import type { CreateOrderIntakeDto } from './dto/order-intake.dto';

describe('OrderIntakeService', () => {
  it('persists a guest inquiry with its items and returns a tracking reference', async () => {
    const create = jest.fn().mockResolvedValue({
      reference: 'HS-TEST-123',
      status: 'PENDING_REVIEW',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const service = new OrderIntakeService({ orderInquiry: { create } } as any);
    const dto = {
      fullName: 'علی محمدی',
      shopName: 'فروشگاه موبایل',
      phone: '09123456789',
      province: 'تهران',
      city: 'تهران',
      address: 'تهران، نمونه',
      notes: 'تماس قبل از ارسال',
      items: [
        {
          modelId: 'gl-apple-15pm',
          sku: 'GLS-APP-15PM',
          name: 'گلس آیفون ۱۵ پرو مکس',
          variantId: 'v1',
          variantLabel: 'شیشه کامل',
          quantity: 25,
          unitPriceToman: 45000,
        },
      ],
    } as CreateOrderIntakeDto;

    const result = await service.create(dto);

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          phone: '09123456789',
          status: 'PENDING_REVIEW',
          items: [expect.objectContaining({ sku: 'GLS-APP-15PM', quantity: 25 })],
        }),
      }),
    );
    expect(result.reference).toBe('HS-TEST-123');
    expect(result.status).toBe('PENDING_REVIEW');
  });
});
