-- Storefront catalog hierarchy, flexible specifications, content and guest intake.
-- Run with: npm run prisma:migrate --workspace=@hamsookala/api

ALTER TABLE "categories"
  ADD COLUMN IF NOT EXISTS "parentId" TEXT,
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;

ALTER TABLE "categories"
  ADD CONSTRAINT "categories_parentId_fkey"
  FOREIGN KEY ("parentId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "categories_parentId_idx" ON "categories"("parentId");

ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "slug" TEXT,
  ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "brand" TEXT,
  ADD COLUMN IF NOT EXISTS "model" TEXT,
  ADD COLUMN IF NOT EXISTS "weightGrams" DECIMAL(10, 3),
  ADD COLUMN IF NOT EXISTS "attributes" JSONB,
  ADD COLUMN IF NOT EXISTS "features" JSONB,
  ADD COLUMN IF NOT EXISTS "variants" JSONB;

CREATE UNIQUE INDEX IF NOT EXISTS "products_slug_key" ON "products"("slug");
CREATE INDEX IF NOT EXISTS "products_slug_idx" ON "products"("slug");

CREATE TABLE IF NOT EXISTS "site_content" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "data" JSONB NOT NULL,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "site_content_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "site_content_key_key" ON "site_content"("key");

CREATE TABLE IF NOT EXISTS "order_inquiries" (
  "id" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
  "source" TEXT NOT NULL DEFAULT 'WEB',
  "fullName" TEXT,
  "shopName" TEXT,
  "phone" TEXT NOT NULL,
  "province" TEXT,
  "city" TEXT,
  "address" TEXT,
  "notes" TEXT,
  "items" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_inquiries_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "order_inquiries_reference_key" ON "order_inquiries"("reference");
CREATE INDEX IF NOT EXISTS "order_inquiries_status_createdAt_idx" ON "order_inquiries"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "order_inquiries_phone_createdAt_idx" ON "order_inquiries"("phone", "createdAt");
