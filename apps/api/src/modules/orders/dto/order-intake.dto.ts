import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class OrderIntakeItemDto {
  @ApiProperty({ example: 'gl-apple-15pm' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  modelId: string;

  @ApiProperty({ example: 'GLS-APP-15PM' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  sku: string;

  @ApiProperty({ example: 'گلس شیشه کامل آیفون ۱۵ پرو مکس' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ example: 'v1' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  variantId?: string;

  @ApiProperty({ example: 'شیشه کامل' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  variantLabel: string;

  @ApiProperty({ example: 10, minimum: 1, maximum: 100000 })
  @IsInt()
  @Min(1)
  @Max(100000)
  quantity: number;

  @ApiPropertyOptional({ example: 45000, description: 'Deprecated: prices are calculated by the backend' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  unitPriceToman?: number;
}

export class CreateOrderIntakeDto {
  @ApiPropertyOptional({ example: 'علی محمدی' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  fullName?: string;

  @ApiPropertyOptional({ example: 'فروشگاه موبایل محمدی' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  shopName?: string;

  @ApiProperty({ example: '09123456789' })
  @Transform(({ value }) =>
    String(value ?? '')
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))),
  )
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد' })
  phone: string;

  @ApiPropertyOptional({ example: 'تهران' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  province?: string;

  @ApiPropertyOptional({ example: 'تهران' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @ApiPropertyOptional({ example: '1234567890' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  postalCode?: string;

  @ApiPropertyOptional({ example: 'تهران، خیابان نمونه، پلاک ۱۲' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @ApiPropertyOptional({ example: 'لطفاً قبل از ارسال تماس بگیرید' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiProperty({ type: [OrderIntakeItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderIntakeItemDto)
  items: OrderIntakeItemDto[];
}
