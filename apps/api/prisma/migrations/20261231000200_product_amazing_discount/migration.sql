-- Optional per-product offer used by the «شگفت‌انگیزها» storefront section.
-- Existing products remain unchanged with a zero discount.
ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "amazingDiscountPercent" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS "products_amazingDiscountPercent_idx"
  ON "products"("amazingDiscountPercent");
