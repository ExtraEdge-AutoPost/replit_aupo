ALTER TABLE "users" DROP COLUMN IF EXISTS "streak_rewards";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN IF EXISTS "current_streak";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN IF EXISTS "longest_streak";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN IF EXISTS "last_upload_date";--> statement-breakpoint
DROP TABLE IF EXISTS "user_rewards" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "streak_rewards" CASCADE;--> statement-breakpoint
DROP TYPE IF EXISTS "reward_type";