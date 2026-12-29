#!/usr/bin/env node
/**
 * Build a public, price-free catalog snapshot from price_list.xlsx.
 *
 * The database import remains the source of truth for registered-user pricing.
 * This script intentionally never writes prices into the generated JSON.
 * Run from the repository root: node scripts/build-catalog-from-excel.js
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const XLSX = require('xlsx');
const AdmZip = require('adm-zip');

const root = path.resolve(__dirname, '..');
const workbookPath = path.join(root, 'price_list.xlsx');
const outputDirectory = path.join(root, 'apps/web/src/content');
const imageDirectory = path.join(root, 'apps/web/public/products/excel');
const temporaryDirectory = path.join(require('os').tmpdir(), 'hamsookala-catalog-images');
fs.mkdirSync(outputDirectory, { recursive: true });
fs.mkdirSync(imageDirectory, { recursive: true });
fs.mkdirSync(temporaryDirectory, { recursive: true });

const workbook = XLSX.readFile(workbookPath);
const sheet = workbook.Sheets[workbook.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });

const categorySlugs = {
  'کابل': 'cable',
  'کابل aux': 'aux-cable',
  'هندزفری': 'headset',
  'متفرقه': 'other',
  'هلدر': 'holder',
  'شارژر': 'charger',
  'تبدیل': 'adapter',
  'کابل پاوربانکی': 'powerbank-cable',
  'اسپیکر': 'speaker',
  'فندکی': 'car-charger',
  'پاوربانک': 'powerbank',
  'ایرپاد': 'earbuds',
  'هدفون': 'headphone',
};
const categoryImages = {
  'کابل': '/categories/cat-cable.jpg',
  'کابل aux': '/categories/cat-cable.jpg',
  'هندزفری': '/categories/cat-headphone.jpg',
  'متفرقه': '/categories/cat-other.jpg',
  'هلدر': '/categories/cat-holder.jpg',
  'شارژر': '/categories/cat-powerbank.jpg',
  'تبدیل': '/categories/cat-cable.jpg',
  'کابل پاوربانکی': '/categories/cat-cable.jpg',
  'اسپیکر': '/categories/cat-headphone.jpg',
  'فندکی': '/categories/cat-powerbank.jpg',
  'پاوربانک': '/categories/cat-powerbank.jpg',
  'ایرپاد': '/categories/cat-airpods.jpg',
  'هدفون': '/categories/cat-headphone.jpg',
};
const knownAttributeKeys = new Set([
  'برند', 'مدل', 'طول', 'توان', 'پورت', 'جنس', 'رنگ', 'ظرفیت', 'گارانتی',
  'نوع', 'اتصال', 'سایز', 'وزن', 'ضخامت', 'سازگاری', 'ولتاژ', 'جریان',
  'نویز', 'بلوتوث', 'شارژ', 'مقاومت', 'خروجی', 'ورودی', 'درگاه', 'باتری',
]);

function cleanText(value) {
  return String(value ?? '')
    .replace(/^\s*["“]+|["”]+\s*$/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim();
}

function cleanLine(value) {
  return cleanText(value)
    .replace(/^[\s\p{Extended_Pictographic}\p{So}]+/gu, '')
    .trim();
}

function cleanName(value) {
  return cleanLine(value).replace(/^[-–—:\s]+/, '').trim();
}

function slugify(value) {
  return cleanText(value)
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'product';
}

function parseAttributes(description) {
  const attributes = {};
  const features = [];
  const lines = cleanText(description).split('\n').map(cleanLine).filter(Boolean);
  for (const line of lines) {
    // Excel descriptions commonly use "طول ۱.۸ متر: توضیح" or "برند: Apple".
    // Keep the specification value separate from its explanatory sentence.
    const colon = line.match(/^([^:：]{1,60})[:：]\s*(.*)$/);
    if (colon) {
      const left = cleanLine(colon[1]).replace(/\s+/g, ' ');
      const right = cleanText(colon[2]);
      const firstWord = left.split(/\s+/)[0];
      if (knownAttributeKeys.has(left) && right) {
        attributes[left] = right.slice(0, 500);
        continue;
      }
      if (knownAttributeKeys.has(firstWord)) {
        const value = cleanText(left.slice(firstWord.length)) || right;
        if (value) attributes[firstWord] = value.slice(0, 500);
        if (right && right !== value && features.length < 24) features.push(right.slice(0, 500));
        continue;
      }
    }
    const withoutColon = line.match(/^([^\s:：]+)\s+(.+)$/);
    if (withoutColon && knownAttributeKeys.has(withoutColon[1])) {
      attributes[withoutColon[1]] = cleanText(withoutColon[2]).slice(0, 500);
      continue;
    }
    if (line.length > 2 && features.length < 24) features.push(line.slice(0, 500));
  }
  return { attributes, features };
}

function extractImages() {
  const zip = new AdmZip(workbookPath);
  const drawingEntry = zip.getEntry('xl/drawings/drawing1.xml');
  const relsEntry = zip.getEntry('xl/drawings/_rels/drawing1.xml.rels');
  if (!drawingEntry || !relsEntry) return new Map();
  const drawing = drawingEntry.getData().toString('utf8');
  const rels = relsEntry.getData().toString('utf8');
  const relationshipById = new Map();
  for (const match of rels.matchAll(/<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"[^>]*\/>/g)) {
    relationshipById.set(match[1], match[2]);
  }
  // Attribute order in this workbook is Id then Target; handle the reverse too.
  for (const match of rels.matchAll(/<Relationship\b[^>]*\bTarget="([^"]+)"[^>]*\bId="([^"]+)"[^>]*\/>/g)) {
    relationshipById.set(match[2], match[1]);
  }
  const imagesByRow = new Map();
  const anchorPattern = /<oneCellAnchor\b[\s\S]*?<\/oneCellAnchor>/g;
  for (const anchorMatch of drawing.matchAll(anchorPattern)) {
    const anchor = anchorMatch[0];
    const from = anchor.match(/<from>[\s\S]*?<col>(\d+)<\/col>[\s\S]*?<row>(\d+)<\/row>[\s\S]*?<\/from>/);
    const embed = anchor.match(/r:embed="([^"]+)"/);
    if (!from || !embed) continue;
    const target = relationshipById.get(embed[1]);
    if (!target) continue;
    const entry = zip.getEntry(target.replace(/^\//, ''));
    if (!entry) continue;
    const rowNumber = Number(from[2]) + 1;
    const column = Number(from[1]) + 1;
    const extension = path.extname(target).toLowerCase() || '.jpg';
    const temporaryPath = path.join(temporaryDirectory, `${rowNumber}-${column}-${path.basename(target)}`);
    fs.writeFileSync(temporaryPath, entry.getData());
    if (!imagesByRow.has(rowNumber)) imagesByRow.set(rowNumber, []);
    imagesByRow.get(rowNumber).push({ column, temporaryPath, extension });
  }
  return imagesByRow;
}

function optimizeImage(source, destinationBase) {
  const webpPath = `${destinationBase}.webp`;
  const result = spawnSync('convert', [source, '-resize', '900x900>', '-strip', '-quality', '82', webpPath], { stdio: 'ignore' });
  if (result.status === 0 && fs.existsSync(webpPath)) return `/products/excel/${path.basename(webpPath)}`;
  const extension = path.extname(source) || '.jpg';
  const fallbackPath = `${destinationBase}${extension}`;
  fs.copyFileSync(source, fallbackPath);
  return `/products/excel/${path.basename(fallbackPath)}`;
}

const imagesByRow = extractImages();
const products = [];
const categories = new Map();
const errors = [];
let currentCategory = null;
let headerSeen = false;

rows.forEach((row, index) => {
  const rowNumber = index + 1;
  const first = cleanText(row[0]);
  const second = cleanText(row[1]);
  if (!headerSeen) {
    if (first === 'کد محصول' && second === 'نام محصول') headerSeen = true;
    return;
  }
  if (first.includes('دسته‌بندی') || first.includes('دسته بندی')) {
    currentCategory = cleanText(first.split(':')[1] || first.split('：')[1]);
    if (currentCategory && !categories.has(currentCategory)) {
      const slug = categorySlugs[currentCategory] || slugify(currentCategory);
      categories.set(currentCategory, {
        id: slug,
        name: currentCategory,
        slug,
        parentId: null,
        image: categoryImages[currentCategory] || '/categories/cat-other.jpg',
      });
    }
    return;
  }
  const sku = first;
  const name = cleanName(second);
  if (!sku && !name) return;
  if (!sku || !name) {
    errors.push({ row: rowNumber, message: 'SKU یا نام محصول خالی است' });
    return;
  }
  if (/^\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}$/.test(sku)) return;
  if (!currentCategory) {
    errors.push({ row: rowNumber, sku, message: 'دسته‌بندی برای این ردیف مشخص نشده است' });
    return;
  }
  if (products.some((product) => product.sku === sku)) {
    errors.push({ row: rowNumber, sku, message: 'SKU تکراری است' });
    return;
  }
  const category = categories.get(currentCategory);
  const { attributes, features } = parseAttributes(row[4]);
  const images = (imagesByRow.get(rowNumber) || [])
    .sort((a, b) => a.column - b.column)
    .map((image) => optimizeImage(image.temporaryPath, path.join(imageDirectory, `${slugify(sku)}-${image.column}`)));
  if (!images.length) images.push(category.image || '/hero-wholesale.jpg');
  products.push({
    id: sku,
    sku,
    slug: slugify(sku),
    name,
    description: cleanText(row[4]),
    categoryId: category.slug,
    categoryName: currentCategory,
    images,
    attributes,
    features,
    stockQuantity: null,
    isAvailable: true,
    sourceRow: rowNumber,
  });
});

// Add useful optional hierarchy without changing the Excel source categories.
for (const category of categories.values()) {
  if (category.name === 'کابل aux' || category.name === 'کابل پاوربانکی') {
    category.parentId = categories.get('کابل')?.slug || null;
  }
}

const output = {
  source: 'price_list.xlsx',
  generatedAt: new Date().toISOString(),
  categories: Array.from(categories.values()),
  products,
  importErrors: errors,
};
fs.writeFileSync(path.join(outputDirectory, 'catalog.json'), JSON.stringify(output, null, 2) + '\n');
console.log(`Built ${products.length} products in ${categories.size} categories; ${errors.length} rows skipped.`);
console.log(`Images: ${Array.from(imagesByRow.values()).reduce((sum, items) => sum + items.length, 0)}`);
console.log(`Output: ${path.join(outputDirectory, 'catalog.json')}`);
if (errors.length) console.log('Skipped rows:', errors);
