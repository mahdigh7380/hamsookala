'use client';

import type { CatalogProduct } from '@/lib/catalog';
import { variantKey, variantLabel } from '@/lib/cart';
import { formatNumber } from '@/lib/format';

interface VariantQuantitySelectorProps {
  product: CatalogProduct;
  value: Record<string, number>;
  onChange: (value: Record<string, number>) => void;
  multi?: boolean;
  compact?: boolean;
}

/**
 * Each compatible model has its own checkbox and quantity. A customer can
 * select several models and add all of them with one action.
 */
export function VariantQuantitySelector({ product, value, onChange, multi = true, compact = false }: VariantQuantitySelectorProps) {
  const variants = product.variants.length ? product.variants : [undefined];
  const selectedCount = variants.filter((variant, index) => Number(value[variantKey(variant, index)]) > 0).length;

  function setQuantity(id: string, quantity: number, checked = true) {
    const next = { ...value, [id]: checked ? Math.min(100000, Math.max(1, Math.floor(quantity || 1))) : 0 };
    onChange(next);
  }

  return (
    <div className={compact ? 'mt-3' : 'mt-6'}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs font-extrabold text-ink">مدل / سازگاری را انتخاب کنید</span>
        {multi && <span className="text-[11px] text-muted">{formatNumber(selectedCount)} مدل انتخاب شده</span>}
      </div>
      <div className="space-y-2">
        {variants.map((variant, index) => {
          const id = variantKey(variant, index);
          const checked = Number(value[id]) > 0;
          const stock = variant?.stockQuantity;
          return (
            <div key={id} className={`flex flex-wrap items-center gap-2 rounded-xl border p-2.5 ${checked ? 'border-brand-200 bg-brand-50/60' : 'border-slate-200 bg-white'}`}>
              {multi && <input type="checkbox" checked={checked} onChange={(event) => setQuantity(id, Number(value[id]) || 1, event.target.checked)} className="h-4 w-4 accent-brand-600" aria-label={`انتخاب ${variantLabel(variant, index)}`} />}
              <span className={`min-w-0 flex-1 text-xs font-bold leading-5 ${checked ? 'text-brand-800' : 'text-slate-600'}`}>
                {variantLabel(variant, index)}
                {stock === 0 && <span className="mr-2 text-[10px] font-normal text-red-500">ناموجود</span>}
              </span>
              <input
                type="number"
                min={1}
                max={100000}
                disabled={!checked || stock === 0}
                value={checked ? Number(value[id]) || 1 : 1}
                onChange={(event) => setQuantity(id, Number(event.target.value))}
                className="input h-9 w-24 py-0 text-xs disabled:bg-slate-50"
                aria-label={`تعداد ${variantLabel(variant, index)}`}
              />
              <span className="text-[10px] text-slate-400">عدد</span>
            </div>
          );
        })}
      </div>
      {multi && <p className="mt-2 text-[11px] leading-5 text-muted">برای هر مدل تعداد جداگانه وارد کنید؛ همه انتخاب‌ها با یک دکمه به سبد اضافه می‌شوند.</p>}
    </div>
  );
}
