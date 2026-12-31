import { z } from 'zod';

export enum RoleCode {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  ACCOUNTANT = 'ACCOUNTANT',
  WAREHOUSE_OPERATOR = 'WAREHOUSE_OPERATOR',
  SALES_MANAGER = 'SALES_MANAGER',
  CUSTOMER = 'CUSTOMER',
}

export enum UserStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  BLOCKED = 'BLOCKED',
}

export enum PriceLevel {
  LEVEL_1 = 'LEVEL_1',
  LEVEL_2 = 'LEVEL_2',
  LEVEL_3 = 'LEVEL_3',
}

/**
 * A stable, phone-independent identifier used only while an older row is
 * waiting for the username migration to finish. Persisted usernames always
 * win; this value is never derived from the phone number.
 */
export function usernameFromId(id: string): string {
  return `user_${id.slice(-12)}`;
}

export function usernameFor(user: { id: string; username?: string | null }): string {
  return user.username?.trim() || usernameFromId(user.id);
}

export const CURRENCY_UNIT = 'TOMAN' as const;

export const FINANCIAL_DEFAULTS = {
  CASH_DIVISOR: '1.15',
  CHEQUE_WALLET_DIVISOR: '1.12',
  LEVEL_1_DIVISOR: '1.2',
  LEVEL_2_DIVISOR: '1.1',
  LEVEL_3_DIVISOR: '1',
  ROUNDING_STEP_TOMAN: 1000,
  MAX_CHEQUE_DAYS: 100,
  COMMISSION_LEVEL_1_RATE: '0.05',
  COMMISSION_LEVEL_2_RATE: '0.03',
} as const;

export const iranPhoneSchema = z
  .string()
  .trim()
  .regex(/^09\d{9}$/, 'شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد');

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'کد تأیید باید ۶ رقم باشد');

export const requestOtpSchema = z.object({
  phone: iranPhoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: iranPhoneSchema,
  code: otpCodeSchema,
});

export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
