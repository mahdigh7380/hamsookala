import { IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PriceLevel, RoleCode, UserStatus } from '@hamsookala/shared';

export class CompleteProfileDto {
  @ApiPropertyOptional({ example: 'customer_test', description: 'نام کاربری یکتا؛ بدون شماره موبایل' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_.-]{3,50}$/, { message: 'نام کاربری باید ۳ تا ۵۰ حرف انگلیسی، عدد، نقطه، خط تیره یا underline باشد' })
  username?: string;

  @ApiProperty({ example: 'علی رضایی' })
  @IsString()
  fullName: string;

  @ApiProperty({ example: 'موبایل رضایی' })
  @IsString()
  shopName: string;

  @ApiProperty({ example: 'تهران' })
  @IsString()
  province: string;

  @ApiProperty({ example: 'تهران' })
  @IsString()
  city: string;

  @ApiProperty({ example: 'خیابان جمهوری، پاساژ علاءالدین' })
  @IsString()
  address: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  guildInfo?: string;

  @ApiPropertyOptional({ description: 'نام کاربری معرف؛ برای سازگاری با نسخه‌های قبلی شماره موبایل نیز پذیرفته می‌شود' })
  @IsOptional()
  @IsString()
  referrerUsername?: string;

  @ApiPropertyOptional({ description: 'شماره موبایل معرف (فقط برای سازگاری با نسخه‌های قبلی)' })
  @IsOptional()
  @IsString()
  referrerPhone?: string;
}

export class UpdateUserStatusDto {
  @ApiProperty({ enum: UserStatus })
  @IsEnum(UserStatus)
  status: UserStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateUserRoleDto {
  @ApiProperty({ enum: RoleCode, description: 'نقش جدید کاربر' })
  @IsEnum(RoleCode)
  roleCode: RoleCode;
}

export class UpdatePriceLevelDto {
  @ApiProperty({ enum: PriceLevel })
  @IsEnum(PriceLevel)
  priceLevel: PriceLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
