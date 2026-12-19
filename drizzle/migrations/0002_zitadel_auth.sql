-- Clear legacy Better Auth sessions so plaintext tokens are never reused.
DELETE FROM "session";
--> statement-breakpoint
DROP TABLE IF EXISTS "account" CASCADE;
--> statement-breakpoint
DROP TABLE IF EXISTS "verification" CASCADE;
--> statement-breakpoint
DROP TABLE IF EXISTS "password_reset_token" CASCADE;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "zitadel_id" text;
--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_zitadel_id_unique" UNIQUE("zitadel_id");
--> statement-breakpoint
ALTER TABLE "session" DROP CONSTRAINT IF EXISTS "session_token_unique";
--> statement-breakpoint
ALTER TABLE "session" DROP COLUMN IF EXISTS "token";
--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "token_hash" text NOT NULL;
--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "id_token" text;
--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_token_hash_unique" UNIQUE("token_hash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "session_user_idx" ON "session" USING btree ("user_id");
