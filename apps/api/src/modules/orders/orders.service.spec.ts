import { BadRequestException } from '@nestjs/common';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const service = new OrdersService();

  it('should block payment after admin revision until customer confirms the new revision', () => {
    const initial = {
      status: 'APPROVED_FOR_PAYMENT' as const,
      revisionNumber: 1,
      customerConfirmedRevision: 1,
    };
    const revised = service.applyAdminRevision(initial);
    expect(revised.revisionNumber).toBe(2);
    expect(revised.status).toBe('PENDING_CUSTOMER_CONFIRM');
    expect(() => service.assertReadyForPayment(revised)).toThrow(BadRequestException);

    const confirmed = service.confirmByCustomer(revised);
    expect(confirmed.customerConfirmedRevision).toBe(2);
    expect(confirmed.status).toBe('APPROVED_FOR_PAYMENT');
    expect(() => service.assertReadyForPayment(confirmed)).not.toThrow();
  });
});
