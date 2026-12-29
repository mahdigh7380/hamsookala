import * as XLSX from 'xlsx';

/**
 * Convert the first worksheet to matrix rows. Keeping the matrix preserves
 * Persian headers and the category separator rows used by price_list.xlsx.
 */
export function readWorkbookRows(buffer: Buffer): Array<Record<string, unknown> | unknown[]> {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('فایل Excel برگه‌ای ندارد');
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false,
    blankrows: false,
  }) as Array<Record<string, unknown> | unknown[]>;
}
