-- Preserve the postal code submitted by the glass/custom quotation form.
ALTER TABLE "order_inquiries"
  ADD COLUMN IF NOT EXISTS "postalCode" TEXT;
