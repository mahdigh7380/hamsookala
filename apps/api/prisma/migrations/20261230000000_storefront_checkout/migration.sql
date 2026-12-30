-- Storefront import diagnostics and end-to-end order/shipping workflow.

ALTER TABLE "catalog_import_batches"
  ADD COLUMN IF NOT EXISTS "categories" JSONB;

ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "fullName" TEXT,
  ADD COLUMN IF NOT EXISTS "shopName" TEXT,
  ADD COLUMN IF NOT EXISTS "phone" TEXT,
  ADD COLUMN IF NOT EXISTS "province" TEXT,
  ADD COLUMN IF NOT EXISTS "city" TEXT,
  ADD COLUMN IF NOT EXISTS "address" TEXT,
  ADD COLUMN IF NOT EXISTS "postalCode" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingMethod" TEXT DEFAULT 'POST',
  ADD COLUMN IF NOT EXISTS "trackingCode" TEXT,
  ADD COLUMN IF NOT EXISTS "shippedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deliveryConfirmedAt" TIMESTAMP(3);

ALTER TABLE "order_items"
  ADD COLUMN IF NOT EXISTS "variantId" TEXT,
  ADD COLUMN IF NOT EXISTS "variantLabel" TEXT;

ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "cashAmountToman" DECIMAL(18, 0);
