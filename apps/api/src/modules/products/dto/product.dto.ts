import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumberString,
  IsObject,
  IsOptional,
  Max,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const productMetadataProperties = {
  attributes: {
    description: 'ویژگی‌های آزاد محصول به صورت کلید/مقدار',
    example: { برند: 'Apple', 'نوع کابل': 'Type-C' },
  },
  features: {
    description: 'ویژگی‌های نمایشی محصول',
    example: ['شارژ سریع', 'جنس کنفی'],
  },
  variants: {
    description: 'تنوع‌ها و سازگاری گوشی‌ها',
    example: [{ id: 'v1', label: 'سامسونگ A54', stockQuantity: 10 }],
  },
  images: { description: 'آدرس تصاویر محصول', example: ['/products/excel/1446-6.webp'] },
  brand: { example: 'Apple' },
  model: { example: 'S23' },
  weightGrams: { example: '20.000' },
  isFeatured: { example: true },
  amazingDiscountPercent: { example: 15, description: '0=غیرفعال؛ ۱ تا ۱۰۰ برای شگفت‌انگیزها' },
  sortOrder: { example: 10 },
} as const;

export class CreateProductDto {
  @ApiProperty({ example: '1446' })
  @IsString()
  sku: string;

  @ApiProperty({ example: 'کابل S23 ORG' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({ example: '5.529300', description: 'قیمت پایه به درهم' })
  @IsNumberString()
  aedBasePrice: string;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  stockQuantity?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional(productMetadataProperties.attributes)
  @IsOptional()
  @IsObject()
  attributes?: Record<string, string>;

  @ApiPropertyOptional(productMetadataProperties.features)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional(productMetadataProperties.variants)
  @IsOptional()
  @IsArray()
  variants?: Array<Record<string, unknown>>;

  @ApiPropertyOptional(productMetadataProperties.images)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional(productMetadataProperties.brand)
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional(productMetadataProperties.model)
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional(productMetadataProperties.weightGrams)
  @IsOptional()
  @IsNumberString()
  weightGrams?: string;

  @ApiPropertyOptional(productMetadataProperties.isFeatured)
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional(productMetadataProperties.amazingDiscountPercent)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  amazingDiscountPercent?: number;

  @ApiPropertyOptional(productMetadataProperties.sortOrder)
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateProductDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumberString()
  aedBasePrice?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  stockQuantity?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional(productMetadataProperties.attributes)
  @IsOptional()
  @IsObject()
  attributes?: Record<string, string>;

  @ApiPropertyOptional(productMetadataProperties.features)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional(productMetadataProperties.variants)
  @IsOptional()
  @IsArray()
  variants?: Array<Record<string, unknown>>;

  @ApiPropertyOptional(productMetadataProperties.images)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional(productMetadataProperties.brand)
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional(productMetadataProperties.model)
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional(productMetadataProperties.weightGrams)
  @IsOptional()
  @IsNumberString()
  weightGrams?: string;

  @ApiPropertyOptional(productMetadataProperties.isFeatured)
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional(productMetadataProperties.amazingDiscountPercent)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  amazingDiscountPercent?: number;

  @ApiPropertyOptional(productMetadataProperties.sortOrder)
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
