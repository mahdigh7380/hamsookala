import * as XLSX from 'xlsx';

/**
 * Convert the worksheet that contains the catalog header to matrix rows.
 * Matrix rows preserve Persian headers, merged category separators and the
 * original row numbers used by the embedded-image extractor.
 */
export function readWorkbookRows(buffer: Buffer): Array<Record<string, unknown> | unknown[]> {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false });
  } catch {
    throw new Error('فایل Excel معتبر نیست یا فرمت آن پشتیبانی نمی‌شود');
  }
  if (!workbook.SheetNames.length) throw new Error('فایل Excel برگه‌ای ندارد');

  const candidates = workbook.SheetNames.map((name) => ({
    name,
    rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], {
      header: 1,
      defval: '',
      raw: false,
      blankrows: false,
    }) as unknown[][],
  }));
  const catalogSheet = candidates.find((candidate) => candidate.rows.some((row) =>
    row.some((cell) => String(cell ?? '').trim() === 'کد محصول' || String(cell ?? '').trim().toLowerCase() === 'sku'),
  ));
  const selected = catalogSheet || candidates[0];
  return selected.rows;
}
