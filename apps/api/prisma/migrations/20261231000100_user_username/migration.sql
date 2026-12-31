-- Add a stable, non-phone username for customer-facing identity.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "username" TEXT;

-- Backfill with the same phone-independent fallback used by the API and web
-- clients. Existing non-empty usernames are preserved.
UPDATE "users"
SET "username" = 'user_' || right("id", 12)
WHERE "username" IS NULL OR "username" = '';

ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "users_username_key" ON "users"("username");
