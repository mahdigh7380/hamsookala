import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PricingEngineService } from '../pricing/pricing-engine.service';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';
import { AuthenticatedUser } from '../../common/decorators/auth.decorators';
import { PriceLevel, RoleCode } from '@hamsookala/shared';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingEngineService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  async listForCustomer(
    user: AuthenticatedUser | undefined,
    search?: string,
    categoryId?: string,
  ) {
    const canSeePrices =
      Boolean(user) &&
      (user!.role !== RoleCode.CUSTOMER || user!.status === 'APPROVED');

    const where: any = {
      deletedAt: null,
      isActive: true,
    };
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      where.OR = [
        { sku: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [products, rateInfo] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: { category: true, images: { orderBy: { sortOrder: 'asc' } } },
        orderBy: { name: 'asc' },
      }),
      this.exchangeRate.getCurrentRate(),
    ]);

    const level = (user?.priceLevel as PriceLevel) || PriceLevel.LEVEL_3;

    return products.map((p: any) => {
      const base = {
        id: p.id,
        sku: p.sku,
        name: p.name,
        description: p.description,
        category: p.category ? { id: p.category.id, name: p.category.name } : null,
        images: p.images.map((img: any) => img.url),
        stockQuantity: p.stockQuantity,
        isAvailable: p.isAvailable,
        updatedAt: p.updatedAt,
      };

      if (!canSeePrices || !rateInfo) {
        return {
          ...base,
          pricesVisible: false,
          chequePriceToman: null,
          cashPriceToman: null,
        };
      }

      const calculated = this.pricing.calculateForCustomer(
        p.aedBasePrice.toString(),
        rateInfo.rate,
        level,
      );

      return {
        ...base,
        pricesVisible: true,
        chequePriceToman: calculated.chequePriceToman,
        cashPriceToman: calculated.cashPriceToman,
        currency: calculated.currency,
      };
    });
  }

  async create(dto: CreateProductDto, adminId: string) {
    const existing = await this.prisma.product.findUnique({ where: { sku: dto.sku } });
    if (existing) {
      throw new ConflictException(`کد کالا (SKU) تکراری است: ${dto.sku}`);
    }

    const aed = new Decimal(dto.aedBasePrice);
    return this.prisma.$transaction(async (tx: any) => {
      const product = await tx.product.create({
        data: {
          sku: dto.sku.trim(),
          name: dto.name.trim(),
          description: dto.description,
          categoryId: dto.categoryId,
          aedBasePrice: aed.toFixed(6),
          stockQuantity: dto.stockQuantity,
          isActive: dto.isActive ?? true,
        },
      });
      await tx.productPriceHistory.create({
        data: {
          productId: product.id,
          newAedPrice: aed.toFixed(6),
          source: 'MANUAL',
          changedById: adminId,
        },
      });
      return product;
    });
  }

  async update(id: string, dto: UpdateProductDto, adminId: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) {
      throw new NotFoundException('محصول مورد نظر یافت نشد');
    }

    return this.prisma.$transaction(async (tx: any) => {
      const updated = await tx.product.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
          categoryId: dto.categoryId,
          aedBasePrice: dto.aedBasePrice
            ? new Decimal(dto.aedBasePrice).toFixed(6)
            : undefined,
          stockQuantity: dto.stockQuantity,
          isActive: dto.isActive,
          isAvailable: dto.isAvailable,
        },
      });

      if (
        dto.aedBasePrice &&
        !new Decimal(dto.aedBasePrice).eq(existing.aedBasePrice.toString())
      ) {
        await tx.productPriceHistory.create({
          data: {
            productId: id,
            oldAedPrice: existing.aedBasePrice,
            newAedPrice: new Decimal(dto.aedBasePrice).toFixed(6),
            source: 'MANUAL',
            changedById: adminId,
          },
        });
      }

      return updated;
    });
  }

  async softDelete(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('محصول یافت نشد');
    return this.prisma.product.update({
      where: { id },
      data: { isActive: false, isAvailable: false, deletedAt: new Date() },
    });
  }
}
