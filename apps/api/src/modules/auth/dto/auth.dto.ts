import { IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestOtpDto {
  @ApiProperty({ example: '09123456789', description: 'شماره موبایل ۱۱ رقمی' })
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد' })
  phone: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '09123456789' })
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل معتبر نیست' })
  phone: string;

  @ApiProperty({ example: '123456', description: 'کد تأیید ۶ رقمی' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'کد تأیید باید ۶ رقم باشد' })
  code: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh Token معتبر' })
  @IsString()
  refreshToken: string;
}
