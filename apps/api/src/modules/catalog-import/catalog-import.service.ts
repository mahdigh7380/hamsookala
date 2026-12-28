import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface ParsedCatalogRow {
  rowNumber: number;
  sku: string;
  name: string;
  categoryName: string | null;
  aedBasePrice: string;
  chequePriceToman?: string | null;
  cashPriceToman?: string | null;
  description?: string | null;
}

export interface CatalogImportError {
  rowNumber: number;
  sku?: string;
  message: string;
}

export type ImportMode = 'PARTIAL' | 'FULL_LIST';

@Injectable()
export class CatalogImportService {
  constructor(private readonly prisma: PrismaService) {}

  private cleanToman(value: unknown): string | null {
    if (value === null || value === undefined || value === '') return null;
    const digits = String(value).replace(/[^\d.]/g, '');
    if (!digits) return null;
    try {
      return new Decimal(digits).toFixed(0);
    } catch {
      return null;
    }
  }

  /**
   * Parses raw worksheet rows matching price_list.xlsx structure:
   * detects category separator rows like "دسته‌بندی: کابل".
   */
  parseRows(rawRows: Array<Record<string, unknown>>): {
    items: ParsedCatalogRow[];
    errors: CatalogImportError[];
  } {
    const items: ParsedCatalogRow[] = [];
    const errors: CatalogImportError[] = [];
    const seenSkus = new Set<string>();
    let currentCategory: string | null = null;

    rawRows.forEach((row, idx) => {
      const rowNumber = idx + 1;
      const skuRaw = String(row['کد محصول'] ?? row['sku'] ?? '').trim();
      const nameRaw = String(row['نام محصول'] ?? row['name'] ?? '').trim();

      if (!skuRaw && !nameRaw) return;

      // Category separator row (e.g. "دسته‌بندی: کابل")
      if (skuRaw.startsWith('دسته‌بندی') || skuRaw.startsWith('دسته بندی')) {
        const cat = skuRaw.split(':')[1]?.trim();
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

      const aedRaw = String(row['قیمت پایه درهم'] ?? row['aedBasePrice'] ?? '')
        .replace(/,/g, '')
        .trim();
      let aedDec: Decimal;
      try {
        aedDec = new Decimal(aedRaw);
        if (aedDec.lte(0)) throw new Error('must be positive');
      } catch {
        errors.push({ rowNumber, sku: skuRaw, message: 'قیمت پایه درهم نامعتبر است' });
        return;
      }

      seenSkus.add(skuRaw);
      items.push({
        rowNumber,
        sku: skuRaw,
        name: nameRaw,
        categoryName: currentCategory,
        aedBasePrice: aedDec.toFixed(6),
        chequePriceToman: this.cleanToman(row['قیمت چکی'] ?? row['chequePriceToman']),
        cashPriceToman: this.cleanToman(row['قیمت نقدی'] ?? row['cashPriceToman']),
        description: row['توضیحات'] ? String(row['توضیحات']).trim() : null,
      });
    });

    return { items, errors };
  }

  async createPreview(
    fileName: string,
    mode: ImportMode,
    rawRows: Array<Record<string, unknown>>,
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

    const disabledCount =
      mode === 'FULL_LIST'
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
        errors: errors as any,
        previewData: items as any,
        uploadedById: adminId,
      },
    });
  }

  async commitBatch(batchId: string, adminId: string) {
    const batch = await this.prisma.catalogImportBatch.findUnique({
      where: { id: batchId },
    });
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
            const slug = item.categoryName.toLowerCase().replace(/\s+/g, '-');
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
        if (!existing) {
          const created = await tx.product.create({
            data: {
              sku: item.sku,
              name: item.name,
              description: item.description,
              categoryId,
              aedBasePrice: item.aedBasePrice,
              chequePriceToman: item.chequePriceToman,
              cashPriceToman: item.cashPriceToman,
              isActive: true,
              isAvailable: true,
            },
          });
          await tx.productPriceHistory.create({
            data: {
              productId: created.id,
              newAedPrice: item.aedBasePrice,
              newChequePrice: item.chequePriceToman,
              newCashPrice: item.cashPriceToman,
              source: 'EXCEL_IMPORT',
              changedById: adminId,
            },
          });
        } else {
          await tx.product.update({
            where: { id: existing.id },
            data: {
              name: item.name,
              description: item.description ?? existing.description,
              categoryId: categoryId ?? existing.categoryId,
              aedBasePrice: item.aedBasePrice,
              chequePriceToman: item.chequePriceToman ?? existing.chequePriceToman,
              cashPriceToman: item.cashPriceToman ?? existing.cashPriceToman,
              isActive: true,
              isAvailable: true,
              deletedAt: null,
            },
          });
          await tx.productPriceHistory.create({
            data: {
              productId: existing.id,
              oldAedPrice: existing.aedBasePrice,
              newAedPrice: item.aedBasePrice,
              oldChequePrice: existing.chequePriceToman,
              newChequePrice: item.chequePriceToman ?? existing.chequePriceToman,
              oldCashPrice: existing.cashPriceToman,
              newCashPrice: item.cashPriceToman ?? existing.cashPriceToman,
              source: 'EXCEL_IMPORT',
              changedById: adminId,
            },
          });
        }
      }

      if (batch.mode === 'FULL_LIST' && incomingSkus.length > 0) {
        // Never physically delete absent products; mark them unavailable.
        await tx.product.updateMany({
          where: { sku: { notIn: incomingSkus }, deletedAt: null },
          data: { isAvailable: false },
        });
      }

      return tx.catalogImportBatch.update({
        where: { id: batchId },
        data: { status: 'COMMITTED', committedAt: new Date() },
      });
    });
  }
}
