-- Remove streak-related columns from users table
ALTER TABLE users
DROP COLUMN IF EXISTS current_streak,
DROP COLUMN IF EXISTS longest_streak,
DROP COLUMN IF EXISTS last_upload_date,
DROP COLUMN IF EXISTS streak_rewards;

-- Drop streak rewards related tables
DROP TABLE IF EXISTS user_rewards;
DROP TABLE IF EXISTS streak_rewards;

-- Drop reward type enum
DROP TYPE IF EXISTS reward_type; 