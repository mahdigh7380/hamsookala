import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import AdmZip from 'adm-zip';

export interface EmbeddedImage {
  rowNumber: number;
  column: number;
  data: Buffer;
  extension: string;
}

function imageDirectory(): string {
  const configured = process.env.CATALOG_IMAGE_DIR;
  if (configured) return path.resolve(configured);
  const candidates = [
    path.resolve(process.cwd(), 'apps/web/public/products/excel'),
    path.resolve(process.cwd(), '../web/public/products/excel'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0];
}

/** Extract images anchored to worksheet rows from an XLSX zip container. */
export function extractEmbeddedImages(buffer: Buffer): EmbeddedImage[] {
  const zip = new AdmZip(buffer);
  const drawingEntry = zip.getEntry('xl/drawings/drawing1.xml');
  const relsEntry = zip.getEntry('xl/drawings/_rels/drawing1.xml.rels');
  if (!drawingEntry || !relsEntry) return [];
  const drawing = drawingEntry.getData().toString('utf8');
  const rels = relsEntry.getData().toString('utf8');
  const relationshipById = new Map<string, string>();
  for (const match of rels.matchAll(/<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"[^>]*\/>/g)) {
    relationshipById.set(match[1], match[2]);
  }
  for (const match of rels.matchAll(/<Relationship\b[^>]*\bTarget="([^"]+)"[^>]*\bId="([^"]+)"[^>]*\/>/g)) {
    relationshipById.set(match[2], match[1]);
  }
  const result: EmbeddedImage[] = [];
  for (const anchorMatch of drawing.matchAll(/<(?:oneCellAnchor|twoCellAnchor)\b[\s\S]*?<\/(?:oneCellAnchor|twoCellAnchor)>/g)) {
    const anchor = anchorMatch[0];
    const from = anchor.match(/<from>[\s\S]*?<col>(\d+)<\/col>[\s\S]*?<row>(\d+)<\/row>[\s\S]*?<\/from>/);
    const embed = anchor.match(/r:embed="([^"]+)"/);
    if (!from || !embed) continue;
    const target = relationshipById.get(embed[1]);
    if (!target) continue;
    const entryName = target.replace(/^\//, '').replace(/^xl\/drawings\//, 'xl/');
    const entry = zip.getEntry(entryName) || zip.getEntry(path.posix.normalize(path.posix.join('xl/drawings', target)));
    if (!entry) continue;
    result.push({
      rowNumber: Number(from[2]) + 1,
      column: Number(from[1]) + 1,
      data: entry.getData(),
      extension: path.extname(target).toLowerCase() || '.jpg',
    });
  }
  return result;
}

/**
 * Save embedded images beside the storefront's generated product assets and
 * return public relative URLs. The source workbook remains the only source of
 * product data; no price is written to an image or public JSON file.
 */
export function storeEmbeddedImages(buffer: Buffer, rows: Array<unknown[]>): Map<number, string[]> {
  const images = extractEmbeddedImages(buffer);
  const byRow = new Map<number, EmbeddedImage[]>();
  for (const image of images) {
    if (!byRow.has(image.rowNumber)) byRow.set(image.rowNumber, []);
    byRow.get(image.rowNumber)!.push(image);
  }
  const directory = imageDirectory();
  fs.mkdirSync(directory, { recursive: true });
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'hamsookala-excel-images-'));
  const urls = new Map<number, string[]>();
  try {
    for (const [rowNumber, rowImages] of byRow.entries()) {
      const sku = String(rows[rowNumber - 1]?.[0] || `row-${rowNumber}`)
        .replace(/[^a-zA-Z0-9\u0600-\u06ff_-]/g, '-')
        .replace(/^-+|-+$/g, '') || `row-${rowNumber}`;
      const rowUrls: string[] = [];
      for (const image of rowImages.sort((a, b) => a.column - b.column)) {
        const destinationBase = path.join(directory, `${sku}-${image.column}`);
        const sourcePath = path.join(temporaryDirectory, `${rowNumber}-${image.column}${image.extension}`);
        fs.writeFileSync(sourcePath, image.data);

        // Keep uploaded assets consistent with the optimized snapshot assets.
        // ImageMagick is optional in production; the original is a safe fallback.
        const webpPath = `${destinationBase}.webp`;
        const converted = spawnSync('convert', [sourcePath, '-resize', '900x900>', '-strip', '-quality', '82', webpPath], { stdio: 'ignore' });
        if (converted.status === 0 && fs.existsSync(webpPath) && fs.statSync(webpPath).size > 0) {
          rowUrls.push(`/products/excel/${sku}-${image.column}.webp`);
          continue;
        }

        const filename = `${sku}-${image.column}${image.extension}`;
        fs.copyFileSync(sourcePath, path.join(directory, filename));
        rowUrls.push(`/products/excel/${filename}`);
      }
      urls.set(rowNumber, rowUrls);
    }
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
  return urls;
}
