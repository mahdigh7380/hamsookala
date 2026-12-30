import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CheckoutItemDto {
  @IsString()
  @MaxLength(120)
  modelId: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  variantId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  variantLabel?: string;

  @IsInt()
  @Min(1)
  @Max(100000)
  quantity: number;
}

export class CheckoutDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  shopName?: string;

  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد' })
  phone: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  province?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  postalCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsIn(['CASH', 'CHEQUE'])
  pricingBasis: 'CASH' | 'CHEQUE';

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items: CheckoutItemDto[];
}

export class ChequeInputDto {
  @IsString()
  @Matches(/^\d+$/, { message: 'مبلغ چک باید عدد صحیح باشد' })
  amountToman: string;

  @IsString()
  dueDate: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class PaymentDto {
  @IsIn(['WALLET', 'CARD_TO_CARD', 'CHEQUE_PAPER', 'CHEQUE_DIGITAL', 'COMBINED'])
  method: 'WALLET' | 'CARD_TO_CARD' | 'CHEQUE_PAPER' | 'CHEQUE_DIGITAL' | 'COMBINED';

  @IsString()
  @Matches(/^\d+$/, { message: 'مبلغ پرداخت باید عدد صحیح باشد' })
  amountToman: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  receiptUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d+$/)
  cashAmountToman?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChequeInputDto)
  cheques?: ChequeInputDto[];
}

export class RejectPaymentDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class OrderRevisionDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d+$/)
  discountToman?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items?: CheckoutItemDto[];
}

export class ShipOrderDto {
  @IsString()
  @MaxLength(120)
  trackingCode: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  shippingMethod?: string;
}
