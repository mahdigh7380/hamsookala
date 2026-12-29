import { IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

const normalizeDigits = (value: unknown) => String(value ?? '')
  .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
  .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

export class RequestOtpDto {
  @ApiProperty({ example: '09123456789', description: 'شماره موبایل ۱۱ رقمی' })
  @Transform(({ value }) => normalizeDigits(value))
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد' })
  phone: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '09123456789' })
  @Transform(({ value }) => normalizeDigits(value))
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل معتبر نیست' })
  phone: string;

  @ApiProperty({ example: '123456', description: 'کد تأیید ۶ رقمی' })
  @Transform(({ value }) => normalizeDigits(value))
  @IsString()
  @Matches(/^\d{6}$/, { message: 'کد تأیید باید ۶ رقم باشد' })
  code: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh Token معتبر' })
  @IsString()
  refreshToken: string;
}
