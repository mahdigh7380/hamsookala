import { usernameFromId } from '@hamsookala/shared';

export const USER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'در انتظار تایید عضویت',
  APPROVED: 'تایید شده',
  REJECTED: 'رد شده',
  BLOCKED: 'مسدود شده',
};

export const USER_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  ACCOUNTANT: 'حسابدار',
  WAREHOUSE_OPERATOR: 'اپراتور انبار',
  SALES_MANAGER: 'مدیر فروش',
  CUSTOMER: 'مشتری / همکار',
};

export interface UserDisplayInfo {
  id?: string | null;
  username?: string | null;
  fullName?: string | null;
  shopName?: string | null;
  phone?: string | null;
  status?: string | null;
  role?: string | null;
}

export function userStatusLabel(status?: string | null): string {
  return (status && USER_STATUS_LABELS[status]) || 'وضعیت حساب نامشخص';
}

export function userRoleLabel(role?: string | null): string {
  return (role && USER_ROLE_LABELS[role]) || 'کاربر همسوکالا';
}

/** Prefer a customer-facing name; never expose the phone number as a username. */
export function userDisplayName(user?: UserDisplayInfo | null): string {
  return user?.fullName?.trim() || user?.shopName?.trim() || 'کاربر همسوکالا';
}

/** The stable public identifier shown in the panel and referral network. */
export function userUsername(user?: UserDisplayInfo | null): string {
  return user?.username?.trim() || (user?.id ? usernameFromId(user.id) : 'نام کاربری ثبت نشده');
}
