/**
 * Remove price-bearing fields from public static content. This is a second
 * boundary in addition to the API's server-side authorization check.
 */
export function scrubPublicContent(value: unknown, key = ''): unknown {
  if (key === 'pricesVisible' || key === 'priceLoginRequired') return value;
  if (/price|aedbase|exchangerate|تومان|درهم/i.test(key)) return undefined;
  if (Array.isArray(value)) {
    return value.map((item) => scrubPublicContent(item)).filter((item) => item !== undefined);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .map(([childKey, childValue]) => [childKey, scrubPublicContent(childValue, childKey)] as const)
      .filter(([, childValue]) => childValue !== undefined));
  }
  if (typeof value === 'string') {
    return value.replace(/(?:\d[\d,.]*\s*(?:تومان|درهم)|(?:تومان|درهم)\s*\d[\d,.]*)/gi, '[قیمت مخفی]');
  }
  return value;
}
