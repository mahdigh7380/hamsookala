export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_REVIEW: 'در انتظار بررسی مدیر',
  PENDING_CUSTOMER_CONFIRM: 'در انتظار تایید مشتری',
  APPROVED_FOR_PAYMENT: 'تایید شده؛ آماده پرداخت',
  PAYMENT_SUBMITTED: 'پرداخت ثبت شد؛ در انتظار تایید',
  PAYMENT_VERIFIED: 'پرداخت تایید شد؛ آماده جمع‌آوری',
  PICKING: 'در حال جمع‌آوری کالا',
  SHIPPED: 'ارسال شده',
  COMPLETED: 'تکمیل شده',
  CANCELLED: 'لغو شده',
};

export function orderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status] || status;
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  WALLET: 'کیف پول',
  CARD_TO_CARD: 'کارت‌به‌کارت',
  CHEQUE_PAPER: 'چک کاغذی',
  CHEQUE_DIGITAL: 'چک دیجیتال',
  COMBINED: 'پرداخت ترکیبی',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'در انتظار تایید',
  VERIFIED: 'تایید شده',
  REJECTED: 'رد شده',
};

export function paymentMethodLabel(method: string): string {
  return PAYMENT_METHOD_LABELS[method] || method;
}

export function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS_LABELS[status] || status;
}

export function money(value: unknown): string {
  const number = Number(value || 0);
  return new Intl.NumberFormat('fa-IR').format(number);
}
