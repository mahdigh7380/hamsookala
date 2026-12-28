import { Injectable, BadRequestException } from '@nestjs/common';

export type OrderStatus =
  | 'PENDING_REVIEW'
  | 'PENDING_CUSTOMER_CONFIRM'
  | 'APPROVED_FOR_PAYMENT'
  | 'PAYMENT_SUBMITTED'
  | 'PICKING'
  | 'COMPLETED'
  | 'CANCELLED';

export interface OrderRevisionState {
  status: OrderStatus;
  revisionNumber: number;
  customerConfirmedRevision: number;
}

@Injectable()
export class OrdersService {
  /**
   * When admin revises an order, revision increments and customer must re-confirm before payment.
   */
  applyAdminRevision(state: OrderRevisionState): OrderRevisionState {
    if (state.status === 'COMPLETED' || state.status === 'CANCELLED') {
      throw new BadRequestException('امکان اصلاح سفارش بسته یا لغوشده وجود ندارد');
    }
    return {
      status: 'PENDING_CUSTOMER_CONFIRM',
      revisionNumber: state.revisionNumber + 1,
      customerConfirmedRevision: state.customerConfirmedRevision,
    };
  }

  confirmByCustomer(state: OrderRevisionState): OrderRevisionState {
    return {
      status: 'APPROVED_FOR_PAYMENT',
      revisionNumber: state.revisionNumber,
      customerConfirmedRevision: state.revisionNumber,
    };
  }

  assertReadyForPayment(state: OrderRevisionState) {
    if (state.status === 'PENDING_CUSTOMER_CONFIRM') {
      throw new BadRequestException(
        'سفارش اصلاح شده است و تا پیش از تأیید نسخه جدید توسط مشتری، امکان پرداخت وجود ندارد',
      );
    }
    if (state.customerConfirmedRevision < state.revisionNumber) {
      throw new BadRequestException('آخرین نسخه فاکتور هنوز توسط مشتری تأیید نشده است');
    }
  }
}
