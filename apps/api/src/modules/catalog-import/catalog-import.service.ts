import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface ParsedCatalogRow {
  rowNumber: number;
  sku: string;
  name: string;
  slug: string;
  categoryName: string | null;
  aedBasePrice: string;
  chequePriceToman?: string | null;
  cashPriceToman?: string | null;
  description?: string | null;
  attributes?: Record<string, string>;
  features?: string[];
  variants?: Array<Record<string, unknown>>;
  images?: string[];
  brand?: string | null;
  model?: string | null;
  weightGrams?: string | null;
}

export interface CatalogImportError {
  rowNumber: number;
  sku?: string;
  message: string;
}

export type ImportMode = 'PARTIAL' | 'FULL_LIST';

const ATTRIBUTE_KEYS = new Set([
  'برند', 'مدل', 'طول', 'توان', 'پورت', 'جنس', 'رنگ', 'ظرفیت', 'گارانتی',
  'نوع', 'اتصال', 'سایز', 'وزن', 'ضخامت', 'سازگاری', 'ولتاژ', 'جریان',
  'نویز', 'بلوتوث', 'شارژ', 'مقاومت', 'خروجی', 'ورودی', 'درگاه', 'باتری',
]);

function normalizeDigits(value: unknown): string {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

function cleanText(value: unknown): string {
  return String(value ?? '')
    .replace(/^\s*["“]+|["”]+\s*$/g, '')
    .replace(/\r\n?/g, '\n')
    .trim();
}

function cleanLine(value: unknown): string {
  return cleanText(value)
    .replace(/^[\s\p{Extended_Pictographic}\p{So}]+/gu, '')
    .trim();
}

function slugify(value: string): string {
  return cleanText(value)
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || `product-${Date.now()}`;
}

function rowValue(row: Record<string, unknown> | unknown[], keys: string[], index?: number): unknown {
  if (Array.isArray(row)) return index === undefined ? undefined : row[index];
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') return row[key];
  }
  return undefined;
}

@Injectable()
export class CatalogImportService {
  constructor(private readonly prisma: PrismaService) {}

  private cleanToman(value: unknown): string | null {
    if (value === null || value === undefined || value === '') return null;
    const normalized = normalizeDigits(value).replace(/,/g, '');
    const digits = normalized.replace(/[^\d.]/g, '');
    if (!digits) return null;
    try {
      return new Decimal(digits).toFixed(0);
    } catch {
      return null;
    }
  }

  private parseAttributes(description: unknown, row: Record<string, unknown> | unknown[]): {
    attributes: Record<string, string>;
    features: string[];
  } {
    const attributes: Record<string, string> = {};
    const features: string[] = [];
    const explicit = !Array.isArray(row) ? row['attributes'] ?? row['ویژگی‌ها'] : undefined;
    if (explicit && typeof explicit === 'object' && !Array.isArray(explicit)) {
      for (const [key, value] of Object.entries(explicit as Record<string, unknown>)) {
        if (cleanText(key) && value !== null && value !== undefined) attributes[cleanText(key)] = cleanText(value);
      }
    } else if (typeof explicit === 'string') {
      try {
        const parsed = JSON.parse(explicit);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [key, value] of Object.entries(parsed)) attributes[cleanText(key)] = cleanText(value);
        }
      } catch {
        // A free-form attributes column is treated as features below.
      }
    }

    const lines = cleanText(description).split('\n').map(cleanLine).filter(Boolean);
    for (const line of lines) {
      const colon = line.match(/^([^:：]{1,60})[:：]\s*(.*)$/);
      if (colon) {
        const left = cleanLine(colon[1]).replace(/\s+/g, ' ');
        const right = cleanText(colon[2]);
        const firstWord = left.split(/\s+/)[0];
        if (ATTRIBUTE_KEYS.has(left) && right) {
          attributes[left] = right.slice(0, 500);
          continue;
        }
        if (ATTRIBUTE_KEYS.has(firstWord)) {
          const value = cleanText(left.slice(firstWord.length)) || right;
          if (value) attributes[firstWord] = value.slice(0, 500);
          if (right && right !== value && features.length < 24) features.push(right.slice(0, 500));
          continue;
        }
      }
      const withoutColon = line.match(/^([^\s:：]+)\s+(.+)$/);
      if (withoutColon && ATTRIBUTE_KEYS.has(withoutColon[1])) {
        attributes[withoutColon[1]] = cleanText(withoutColon[2]).slice(0, 500);
        continue;
      }
      if (line.length > 2 && features.length < 24) features.push(line.slice(0, 500));
    }
    return { attributes, features };
  }

  private parseVariants(value: unknown): Array<Record<string, unknown>> | undefined {
    if (!value) return undefined;
    if (Array.isArray(value)) return value as Array<Record<string, unknown>>;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : undefined;
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  /**
   * Parses raw worksheet rows matching price_list.xlsx structure:
   * detects category separator rows, metadata rows and product attributes.
   */
  parseRows(rawRows: Array<Record<string, unknown> | unknown[]>): {
    items: ParsedCatalogRow[];
    errors: CatalogImportError[];
  } {
    const items: ParsedCatalogRow[] = [];
    const errors: CatalogImportError[] = [];
    const seenSkus = new Set<string>();
    let currentCategory: string | null = null;

    rawRows.forEach((row, idx) => {
      const rowNumber = idx + 1;
      const skuRaw = cleanText(rowValue(row, ['کد محصول', 'sku', 'کد'], 0)).trim();
      const nameRaw = cleanText(rowValue(row, ['نام محصول', 'name', 'نام'], 1)).trim();

      // Header and document metadata are not products.
      if (skuRaw === 'کد محصول' || nameRaw === 'نام محصول') return;
      if (/^\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}$/.test(skuRaw) && nameRaw.includes('پخش')) return;
      if (!skuRaw && !nameRaw) return;

      if (skuRaw.startsWith('دسته‌بندی') || skuRaw.startsWith('دسته بندی') || nameRaw.startsWith('دسته‌بندی')) {
        const source = skuRaw.startsWith('دسته') ? skuRaw : nameRaw;
        const cat = cleanText(source.split(':')[1] || source.split('：')[1]);
        if (cat) currentCategory = cat;
        return;
      }
      if (!skuRaw) {
        errors.push({ rowNumber, message: 'کد محصول (SKU) خالی است' });
        return;
      }
      if (!nameRaw) {
        errors.push({ rowNumber, sku: skuRaw, message: 'نام محصول خالی است' });
        return;
      }
      if (seenSkus.has(skuRaw)) {
        errors.push({ rowNumber, sku: skuRaw, message: 'کد محصول (SKU) در فایل تکراری است' });
        return;
      }

      const aedRaw = normalizeDigits(
        rowValue(row, ['قیمت پایه درهم', 'aedBasePrice'], 8),
      ).replace(/,/g, '').trim();
      let aedDec: Decimal;
      try {
        aedDec = new Decimal(aedRaw);
        if (aedDec.lte(0)) throw new Error('must be positive');
      } catch {
        errors.push({ rowNumber, sku: skuRaw, message: 'قیمت پایه درهم نامعتبر است' });
        return;
      }

      const description = cleanText(rowValue(row, ['توضیحات', 'description'], 4)) || null;
      const { attributes, features } = this.parseAttributes(description, row);
      const explicitBrand = cleanText(rowValue(row, ['برند', 'brand'], 9));
      const explicitModel = cleanText(rowValue(row, ['مدل', 'model'], 10));
      const attachedImages = Array.isArray(row)
        ? ((row as unknown as { embeddedImages?: unknown }).embeddedImages || [])
        : (row['images'] || row['embeddedImages'] || []);
      const images = [
        ...(Array.isArray(attachedImages) ? attachedImages : []),
        ...[5, 6, 7]
          .map((index) => cleanText(rowValue(row, [`تصویر ${index - 4}`, `image${index - 4}`], index)))
          .filter((value) => value.startsWith('/') || /^https?:\/\//i.test(value)),
      ].map((value) => cleanText(value)).filter((value) => value.startsWith('/') || /^https?:\/\//i.test(value));
      const variants = this.parseVariants(!Array.isArray(row) ? row['تنوع‌ها'] ?? row['variants'] : undefined);
      const weight = cleanText(rowValue(row, ['وزن', 'weightGrams'], 11));

      seenSkus.add(skuRaw);
      items.push({
        rowNumber,
        sku: skuRaw,
        slug: slugify(skuRaw),
        name: cleanLine(nameRaw),
        categoryName: currentCategory,
        aedBasePrice: aedDec.toFixed(6),
        chequePriceToman: this.cleanToman(rowValue(row, ['قیمت چکی', 'chequePriceToman'], 2)),
        cashPriceToman: this.cleanToman(rowValue(row, ['قیمت نقدی', 'cashPriceToman'], 3)),
        description,
        attributes,
        features,
        variants,
        images,
        brand: explicitBrand || attributes['برند'] || null,
        model: explicitModel || attributes['مدل'] || null,
        weightGrams: weight || attributes['وزن'] || null,
      });
    });

    return { items, errors };
  }

  async createPreview(
    fileName: string,
    mode: ImportMode,
    rawRows: Array<Record<string, unknown> | unknown[]>,
    adminId: string,
  ) {
    const { items, errors } = this.parseRows(rawRows);
    const existingProducts = await this.prisma.product.findMany({
      where: { deletedAt: null },
      select: { id: true, sku: true, aedBasePrice: true },
    });
    const existingMap = new Map<string, any>(
      existingProducts.map((p: any) => [p.sku, p]),
    );
    const incomingSkus = new Set(items.map((i) => i.sku));

    let addedCount = 0;
    let updatedCount = 0;
    for (const item of items) {
      if (existingMap.has(item.sku)) updatedCount++;
      else addedCount++;
    }

    const disabledCount = mode === 'FULL_LIST'
      ? existingProducts.filter((p: any) => !incomingSkus.has(p.sku)).length
      : 0;

    return this.prisma.catalogImportBatch.create({
      data: {
        fileName,
        mode,
        status: 'PREVIEW',
        totalRows: rawRows.length,
        addedCount,
        updatedCount,
        disabledCount,
        errorCount: errors.length,
        errors: JSON.parse(JSON.stringify(errors)),
        previewData: JSON.parse(JSON.stringify(items)),
        uploadedById: adminId,
      },
    });
  }

  async commitBatch(batchId: string, adminId: string) {
    const batch = await this.prisma.catalogImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new NotFoundException('گزارش پیش‌نمایش یافت نشد');
    if (batch.status !== 'PREVIEW') {
      throw new BadRequestException('این فایل قبلاً اعمال یا لغو شده است');
    }

    const items = (batch.previewData as unknown as ParsedCatalogRow[]) || [];
    const incomingSkus = items.map((i) => i.sku);

    return this.prisma.$transaction(async (tx: any) => {
      const categoryCache = new Map<string, string>();

      for (const item of items) {
        let categoryId: string | null = null;
        if (item.categoryName) {
          if (categoryCache.has(item.categoryName)) {
            categoryId = categoryCache.get(item.categoryName)!;
          } else {
            const slug = slugify(item.categoryName);
            const cat = await tx.category.upsert({
              where: { name: item.categoryName },
              update: {},
              create: { name: item.categoryName, slug },
            });
            categoryCache.set(item.categoryName, cat.id);
            categoryId = cat.id;
          }
        }

        const existing = await tx.product.findUnique({ where: { sku: item.sku } });
        const productData = {
          name: item.name,
          slug: item.slug || slugify(item.sku),
          description: item.description,
          categoryId: categoryId ?? existing?.categoryId ?? null,
          aedBasePrice: item.aedBasePrice,
          chequePriceToman: item.chequePriceToman,
          cashPriceToman: item.cashPriceToman,
          attributes: item.attributes ?? {},
          features: item.features ?? [],
          variants: item.variants ?? [],
          brand: item.brand ?? null,
          model: item.model ?? null,
          weightGrams: item.weightGrams ?? null,
          isActive: true,
          isAvailable: true,
          deletedAt: null,
        } as any;

        let productId: string;
        if (!existing) {
          const created = await tx.product.create({ data: { ...productData, sku: item.sku } });
          productId = created.id;
        } else {
          productId = existing.id;
          await tx.product.update({ where: { id: existing.id }, data: productData });
        }

        if (item.images?.length) {
          await tx.productImage.deleteMany({ where: { productId } });
          await tx.productImage.createMany({
            data: item.images.map((url, sortOrder) => ({ productId, url, sortOrder })),
          });
        }

        await tx.productPriceHistory.create({
          data: {
            productId,
            oldAedPrice: existing?.aedBasePrice,
            newAedPrice: item.aedBasePrice,
            oldChequePrice: existing?.chequePriceToman,
            newChequePrice: item.chequePriceToman,
            oldCashPrice: existing?.cashPriceToman,
            newCashPrice: item.cashPriceToman,
            source: 'EXCEL_IMPORT',
            changedById: adminId,
          },
        });
      }

      if (batch.mode === 'FULL_LIST' && incomingSkus.length > 0) {
        await tx.product.updateMany({
          where: { sku: { notIn: incomingSkus }, deletedAt: null },
          // FULL_LIST is a synchronization, not just a stock update. Products
          // omitted from the workbook must also leave the public catalog.
          data: { isActive: false, isAvailable: false },
        });
      }

      return tx.catalogImportBatch.update({
        where: { id: batchId },
        data: { status: 'COMMITTED', committedAt: new Date() },
      });
    });
  }
}
