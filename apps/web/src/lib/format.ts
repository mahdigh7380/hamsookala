export function toPersianDigits(value: string | number): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  return String(value).replace(/\d/g, (digit) => persian[Number(digit)]);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(value);
}

export function formatToman(value?: number | null): string {
  if (value === undefined || value === null || value === 0) return 'استعلام قیمت';
  return `${formatNumber(value)} تومان`;
}

export function whatsappUrl(phone: string, message?: string): string {
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${phone}${query}`;
}

export function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

export function phoneHref(phone: string): string {
  const normalized = normalizeDigits(phone).replace(/[^+\d]/g, '');
  return `tel:${normalized}`;
}
