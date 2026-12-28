import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PriceLevel, UserStatus } from '@hamsookala/shared';

export class CompleteProfileDto {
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

  @ApiPropertyOptional({ description: 'شماره موبایل معرف (در صورت وجود یا اجباری بودن)' })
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

export class UpdatePriceLevelDto {
  @ApiProperty({ enum: PriceLevel })
  @IsEnum(PriceLevel)
  priceLevel: PriceLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
