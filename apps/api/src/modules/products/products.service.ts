import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PriceLevel } from '@hamsookala/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { applyDiscountPercent, PricingEngineService } from '../pricing/pricing-engine.service';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';
import { AuthenticatedUser } from '../../common/decorators/auth.decorators';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

export interface CatalogQuery {
  search?: string;
  categoryId?: string;
  categorySlug?: string;
  cat?: string;
  category?: string;
  attribute?: string;
  value?: string;
  brand?: string;
  inStock?: string | boolean;
  amazing?: string | boolean;
  page?: number | string;
  limit?: number | string;
  sort?: string;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  parentId?: string | null;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
}

type ProductRecord = any;
type CategoryRecord = any;
type CategoryHierarchyRecord = {
  id: string;
  parentId: string | null;
};

const PRICE_FIELDS = new Set([
  'aedBasePrice',
  'cashPriceToman',
  'chequePriceToman',
  'priceToman',
  'قیمت',
  'قیمت نقدی',
  'قیمت چکی',
  'قیمت پایه درهم',
  'قیمت پایه',
  'نرخ درهم',
  'price',
  'aed',
]);

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || `product-${Date.now()}`;
}

function asObject(value: unknown): Record<string, string> {
  if (!value) return {};
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return {};
    }
  }
  if (Array.isArray(parsed)) {
    return Object.fromEntries(
      parsed
        .map((item: any) => [String(item?.key ?? item?.name ?? ''), String(item?.value ?? '')])
        .filter(([key, value]) => key && value),
    );
  }
  if (typeof parsed !== 'object') return {};
  return Object.fromEntries(
    Object.entries(parsed as Record<string, unknown>)
      .filter(([key, value]) => key && value !== null && value !== undefined && !PRICE_FIELDS.has(key))
      .map(([key, value]) => [key, String(value)]),
  );
}

function asArray(value: unknown): any[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

const PRIVATE_PRICE_KEY = /aedbaseprice|exchangerate|basecashpricetoman|basechequepricetoman|pricetoman|cashpricetoman|chequepricetoman|price|aed|قیمت|درهم/i;

function scrubPublicValue(value: unknown, allowed: boolean, key = ''): unknown {
  if (PRIVATE_PRICE_KEY.test(key) && (!allowed || /aedbaseprice|exchangerate|basecash|basecheque/i.test(key))) return undefined;
  if (Array.isArray(value)) return value.map((item) => scrubPublicValue(item, allowed)).filter((item) => item !== undefined);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .map(([childKey, childValue]) => [childKey, scrubPublicValue(childValue, allowed, childKey)] as const)
      .filter(([, childValue]) => childValue !== undefined));
  }
  if (!allowed && typeof value === 'string') {
    return value.replace(/(?:\d[\d,.]*\s*(?:تومان|درهم)|(?:تومان|درهم)\s*\d[\d,.]*)/gi, '[قیمت مخفی]');
  }
  return value;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingEngineService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  private canSeePrices(user?: AuthenticatedUser): boolean {
    // A registered account alone is not enough: the sales team must approve it.
    return Boolean(user && user.status === 'APPROVED');
  }

  private async rateFor(user?: AuthenticatedUser) {
    return this.canSeePrices(user) ? this.exchangeRate.getCurrentRate() : null;
  }

  private serializeProduct(product: ProductRecord, user?: AuthenticatedUser, rateInfo?: any) {
    const canSeePrices = this.canSeePrices(user);
    const rawDiscount = Number(product.amazingDiscountPercent || 0);
    const discountPercent = Number.isFinite(rawDiscount)
      ? Math.min(100, Math.max(0, rawDiscount))
      : 0;
    const attributes = asObject(product.attributes);
    const level = (user?.priceLevel as PriceLevel) || PriceLevel.LEVEL_3;
    let prices: any = {
      pricesVisible: false,
      priceLoginRequired: true,
      currency: 'TOMAN',
    };

    if (canSeePrices) {
      if (rateInfo?.rate && product.aedBasePrice) {
        const calculated = this.pricing.calculateForCustomer(
          product.aedBasePrice.toString(),
          rateInfo.rate,
          level,
        );
        prices = {
          pricesVisible: true,
          priceLoginRequired: false,
          cashPriceToman: Number(calculated.cashPriceToman),
          chequePriceToman: Number(calculated.chequePriceToman),
          currency: calculated.currency,
          priceLevel: calculated.priceLevel,
        };
      } else if (product.cashPriceToman !== null || product.chequePriceToman !== null) {
        // Excel may contain explicit customer prices. They are still never sent
        // to guests or pending accounts.
        prices = {
          pricesVisible: true,
          priceLoginRequired: false,
          cashPriceToman: product.cashPriceToman === null ? null : Number(product.cashPriceToman),
          chequePriceToman: product.chequePriceToman === null ? null : Number(product.chequePriceToman),
          currency: 'TOMAN',
          priceLevel: level,
        };
      }
      if (prices.pricesVisible && discountPercent > 0) {
        // Keep the regular price only for an approved account, then show the
        // discounted amount as the actual customer price.
        prices.originalCashPriceToman = prices.cashPriceToman ?? null;
        prices.originalChequePriceToman = prices.chequePriceToman ?? null;
        prices.cashPriceToman = prices.cashPriceToman === null || prices.cashPriceToman === undefined
          ? null
          : Number(applyDiscountPercent(prices.cashPriceToman, discountPercent));
        prices.chequePriceToman = prices.chequePriceToman === null || prices.chequePriceToman === undefined
          ? null
          : Number(applyDiscountPercent(prices.chequePriceToman, discountPercent));
      }
    }

    const safeAttributes = scrubPublicValue(attributes, canSeePrices) as Record<string, string>;
    const safeDescription = scrubPublicValue(product.description, canSeePrices) as string | null;
    const safeFeatures = scrubPublicValue(asArray(product.features).map((feature: any) =>
      typeof feature === 'string' ? feature : String(feature?.value ?? feature?.name ?? ''),
    ).filter(Boolean), canSeePrices) as string[];
    const variants = (scrubPublicValue(asArray(product.variants), canSeePrices) as any[]).map((variant: any) => {
      if (!canSeePrices) {
        for (const key of ['priceToman', 'cashPriceToman', 'chequePriceToman', 'aedBasePrice']) delete variant[key];
      } else if (discountPercent > 0) {
        for (const key of ['priceToman', 'cashPriceToman', 'chequePriceToman']) {
          if (variant[key] !== null && variant[key] !== undefined && variant[key] !== '') {
            variant[key] = Number(applyDiscountPercent(variant[key], discountPercent));
          }
        }
      }
      return variant;
    });

    return {
      id: product.id,
      sku: product.sku,
      slug: product.slug || product.sku,
      name: scrubPublicValue(product.name, canSeePrices) as string,
      description: safeDescription,
      categoryId: product.categoryId || product.category?.id || null,
      category: product.category
        ? {
            id: product.category.id,
            name: product.category.name,
            slug: product.category.slug,
            parentId: product.category.parentId || null,
          }
        : null,
      images: (product.images || []).map((image: any) => image.url),
      stockQuantity: product.stockQuantity,
      isAvailable: product.isAvailable,
      isFeatured: Boolean(product.isFeatured),
      amazingDiscountPercent: discountPercent,
      isAmazing: discountPercent > 0,
      brand: scrubPublicValue(product.brand || attributes['برند'] || null, canSeePrices) as string | null,
      model: scrubPublicValue(product.model || attributes['مدل'] || null, canSeePrices) as string | null,
      weightGrams: product.weightGrams === null || product.weightGrams === undefined
        ? null
        : Number(product.weightGrams),
      attributes: safeAttributes,
      features: safeFeatures,
      variants,
      createdAt: product.createdAt,
      ...prices,
    };
  }

  private categoryHierarchy(categories: CategoryRecord[]) {
    const childrenByParent = new Map<string, string[]>();
    for (const category of categories) {
      if (!category.parentId) continue;
      const siblings = childrenByParent.get(category.parentId) || [];
      siblings.push(category.id);
      childrenByParent.set(category.parentId, siblings);
    }
    const withDescendants = (categoryId: string): Set<string> => {
      const result = new Set<string>();
      const pending = [categoryId];
      while (pending.length) {
        const current = pending.pop()!;
        if (result.has(current)) continue;
        result.add(current);
        pending.push(...(childrenByParent.get(current) || []));
      }
      return result;
    };
    return { withDescendants };
  }

  private async allActiveProducts(categoryIds?: string[]): Promise<ProductRecord[]> {
    const where: any = { deletedAt: null, isActive: true, isAvailable: true };
    if (categoryIds?.length) where.categoryId = { in: categoryIds };
    const products = await this.prisma.product.findMany({
      where,
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    // Uncategorized products remain visible, but products assigned to an
    // inactive category must not leak into the public catalog.
    return products.filter((product: ProductRecord) => !product.category || product.category.isActive !== false);
  }

  async listCatalog(user: AuthenticatedUser | undefined, query: CatalogQuery = {}) {
    const categories: CategoryRecord[] = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
    const { withDescendants } = this.categoryHierarchy(categories);
    const requestedCategorySlug = query.categorySlug || query.cat || query.category;
    const requestedCategory = requestedCategorySlug
      ? categoryBySlug.get(requestedCategorySlug)
      : categories.find((category) => category.id === query.categoryId);
    // Include every descendant, not only direct children. The same hierarchy
    // is used for filtering and for the counts shown in the navigation.
    const categoryIds = requestedCategory
      ? withDescendants(requestedCategory.id)
      : new Set<string>();
    if (!requestedCategory && (requestedCategorySlug || query.categoryId)) {
      categoryIds.add('__invalid_category__');
    }

    const [products, rateInfo] = await Promise.all([
      this.allActiveProducts(),
      this.rateFor(user),
    ]);

    const normalizedSearch = query.search?.trim().toLocaleLowerCase('fa') || '';
    const normalizedBrand = query.brand?.trim().toLocaleLowerCase('fa') || '';
    const attributeKey = query.attribute?.trim();
    const attributeValue = query.value?.trim().toLocaleLowerCase('fa') || '';
    const inStock = query.inStock === true || query.inStock === 'true';
    const amazingOnly = query.amazing === true || query.amazing === 'true';

    let filtered = products.filter((product) => {
      if (categoryIds.size && !categoryIds.has(product.categoryId)) return false;
      if (amazingOnly && Number(product.amazingDiscountPercent || 0) <= 0) return false;
      const view: any = this.serializeProduct(product, user, rateInfo);
      const searchable = [
        product.sku,
        product.name,
        product.description,
        product.brand,
        product.model,
        ...Object.entries(asObject(product.attributes)).flat(),
      ].join(' ').toLocaleLowerCase('fa');
      if (normalizedSearch && !searchable.includes(normalizedSearch)) return false;
      if (normalizedBrand) {
        const brand = String(view.brand || '').toLocaleLowerCase('fa');
        if (brand !== normalizedBrand) return false;
      }
      if (attributeKey) {
        const attributes = asObject(product.attributes);
        const actual = attributes[attributeKey];
        if (!actual || (attributeValue && !actual.toLocaleLowerCase('fa').includes(attributeValue))) {
          return false;
        }
      }
      if (inStock && (product.stockQuantity === null || product.stockQuantity === undefined || product.stockQuantity <= 0)) {
        return false;
      }
      return true;
    });

    const sort = query.sort || 'newest';
    filtered = [...filtered].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'fa');
      if (sort === 'sku') return a.sku.localeCompare(b.sku, 'fa', { numeric: true });
      if (sort === 'featured') return Number(b.isFeatured) - Number(a.isFeatured);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 24));
    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit)
      .map((product) => this.serializeProduct(product, user, rateInfo));

    const filterMap = new Map<string, Map<string, number>>();
    for (const product of products) {
      const safeAttributes = scrubPublicValue(asObject(product.attributes), this.canSeePrices(user)) as Record<string, string>;
      for (const [key, value] of Object.entries(safeAttributes)) {
        if (!filterMap.has(key)) filterMap.set(key, new Map());
        const values = filterMap.get(key)!;
        values.set(value, (values.get(value) || 0) + 1);
      }
    }
    const filters = Array.from(filterMap.entries()).map(([key, values]) => ({
      key,
      values: Array.from(values.entries())
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'fa'))
        .slice(0, 100),
    })).sort((a, b) => a.key.localeCompare(b.key, 'fa'));

    const categoryProductCounts = new Map(
      categories.map((category) => [
        category.id,
        products.filter((product) => withDescendants(category.id).has(product.categoryId)).length,
      ]),
    );

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      filters,
      categories: categories.map((category) => ({
        id: category.id,
        name: scrubPublicValue(category.name, this.canSeePrices(user)) as string,
        slug: category.slug,
        parentId: category.parentId || null,
        description: scrubPublicValue(category.description, this.canSeePrices(user)) as string | null,
        imageUrl: category.imageUrl,
        productCount: categoryProductCounts.get(category.id) || 0,
      })),
    };
  }

  // Backwards-compatible endpoint used by the existing customer dashboard.
  async listForCustomer(user: AuthenticatedUser | undefined, search?: string, categoryId?: string) {
    const items: any[] = [];
    let page = 1;
    let total = 0;
    do {
      const result = await this.listCatalog(user, { search, categoryId, limit: 100, page });
      if (!result.items.length) break;
      items.push(...result.items);
      total = result.total;
      page += 1;
    } while (items.length < total);
    return items;
  }

  async listAdmin() {
    return this.prisma.product.findMany({
      where: { deletedAt: null },
      include: { category: true, images: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getProduct(identifier: string, user?: AuthenticatedUser) {
    const product = await this.prisma.product.findFirst({
      where: {
        deletedAt: null,
        isActive: true,
        isAvailable: true,
        OR: [{ slug: identifier }, { sku: identifier }, { id: identifier }],
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!product || product.category?.isActive === false) return null;
    const rateInfo = await this.rateFor(user);
    return this.serializeProduct(product, user, rateInfo);
  }

  async create(dto: CreateProductDto, adminId: string) {
    const existing = await this.prisma.product.findUnique({ where: { sku: dto.sku } });
    if (existing) throw new ConflictException(`کد کالا (SKU) تکراری است: ${dto.sku}`);
    const slug = slugify(dto.sku);
    return this.prisma.$transaction(async (tx: any) => {
      const product = await tx.product.create({
        data: {
          sku: dto.sku.trim(),
          slug,
          name: dto.name.trim(),
          description: dto.description,
          categoryId: dto.categoryId,
          aedBasePrice: dto.aedBasePrice,
          stockQuantity: dto.stockQuantity,
          isActive: dto.isActive ?? true,
          attributes: dto.attributes ?? {},
          features: dto.features ?? [],
          variants: dto.variants ?? [],
          brand: dto.brand,
          model: dto.model,
          weightGrams: dto.weightGrams,
          isFeatured: dto.isFeatured ?? false,
          amazingDiscountPercent: dto.amazingDiscountPercent ?? 0,
          sortOrder: dto.sortOrder ?? 0,
        } as any,
      });
      if (dto.images?.length) {
        await tx.productImage.createMany({
          data: dto.images.map((url, sortOrder) => ({ productId: product.id, url, sortOrder })),
        });
      }
      await tx.productPriceHistory.create({
        data: {
          productId: product.id,
          newAedPrice: dto.aedBasePrice,
          source: 'MANUAL',
          changedById: adminId,
        },
      });
      return product;
    });
  }

  async update(id: string, dto: UpdateProductDto, adminId: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('محصول مورد نظر یافت نشد');
    return this.prisma.$transaction(async (tx: any) => {
      const updated = await tx.product.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
          categoryId: dto.categoryId,
          aedBasePrice: dto.aedBasePrice,
          stockQuantity: dto.stockQuantity,
          isActive: dto.isActive,
          isAvailable: dto.isAvailable,
          attributes: dto.attributes,
          features: dto.features,
          variants: dto.variants,
          brand: dto.brand,
          model: dto.model,
          weightGrams: dto.weightGrams,
          isFeatured: dto.isFeatured,
          amazingDiscountPercent: dto.amazingDiscountPercent,
          sortOrder: dto.sortOrder,
        } as any,
      });
      if (dto.images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (dto.images.length) {
          await tx.productImage.createMany({
            data: dto.images.map((url, sortOrder) => ({ productId: id, url, sortOrder })),
          });
        }
      }
      if (dto.aedBasePrice && existing.aedBasePrice.toString() !== dto.aedBasePrice) {
        await tx.productPriceHistory.create({
          data: {
            productId: id,
            oldAedPrice: existing.aedBasePrice,
            newAedPrice: dto.aedBasePrice,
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

  async listCategories() {
    const [categories, products] = await Promise.all([
      this.prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
      this.prisma.product.findMany({
        where: { deletedAt: null, isActive: true, isAvailable: true },
        select: { categoryId: true },
      }),
    ]);
    const { withDescendants } = this.categoryHierarchy(categories);
    return categories.map((category: CategoryRecord) => ({
      id: category.id,
      name: scrubPublicValue(category.name, false) as string,
      slug: category.slug,
      parentId: category.parentId || null,
      description: scrubPublicValue(category.description, false) as string | null,
      imageUrl: category.imageUrl,
      sortOrder: category.sortOrder,
      productCount: products.filter((product: any) => withDescendants(category.id).has(product.categoryId)).length,
      children: categories
        .filter((child: CategoryRecord) => child.parentId === category.id)
        .map((child: CategoryRecord) => child.slug),
    }));
  }

  async createCategory(dto: CategoryInput, adminId: string) {
    const name = dto.name?.trim();
    if (!name) throw new BadRequestException('نام دسته‌بندی الزامی است');
    const slug = slugify(dto.slug || name);
    const existing = await this.prisma.category.findFirst({ where: { OR: [{ name }, { slug }] } });
    if (existing) throw new ConflictException('نام یا slug دسته‌بندی تکراری است');
    if (dto.parentId) {
      const parent = await this.prisma.category.findUnique({ where: { id: dto.parentId } });
      if (!parent) throw new BadRequestException('دسته والد یافت نشد');
    }
    return this.prisma.category.create({
      data: {
        name,
        slug,
        parentId: dto.parentId || null,
        description: dto.description,
        imageUrl: dto.imageUrl,
        sortOrder: dto.sortOrder ?? 0,
      } as any,
    });
  }

  async updateCategory(id: string, dto: Partial<CategoryInput>) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('دسته‌بندی یافت نشد');
    if (dto.parentId === id) throw new BadRequestException('دسته نمی‌تواند والد خودش باشد');
    if (dto.parentId) {
      const allCategories: CategoryHierarchyRecord[] = await this.prisma.category.findMany({
        select: { id: true, parentId: true },
      });
      const categoriesById = new Map<string, CategoryHierarchyRecord>(
        allCategories.map((category) => [category.id, category]),
      );
      const visited = new Set<string>([id]);
      let current: CategoryHierarchyRecord | undefined = categoriesById.get(dto.parentId);
      if (!current) throw new BadRequestException('دسته والد یافت نشد');
      while (current) {
        if (visited.has(current.id)) throw new BadRequestException('ایجاد چرخه در hierarchy دسته‌ها مجاز نیست');
        visited.add(current.id);
        const parentId: string | null = current.parentId;
        current = parentId ? categoriesById.get(parentId) : undefined;
      }
    }
    if (dto.name || dto.slug) {
      const duplicate = await this.prisma.category.findFirst({
        where: { id: { not: id }, OR: [...(dto.name ? [{ name: dto.name }] : []), ...(dto.slug ? [{ slug: slugify(dto.slug) }] : [])] },
      });
      if (duplicate) throw new ConflictException('نام یا slug دسته‌بندی تکراری است');
    }
    return this.prisma.category.update({
      where: { id },
      data: {
        name: dto.name,
        slug: dto.slug ? slugify(dto.slug) : undefined,
        parentId: dto.parentId === undefined ? undefined : dto.parentId || null,
        description: dto.description,
        imageUrl: dto.imageUrl,
        sortOrder: dto.sortOrder,
      } as any,
    });
  }
}
