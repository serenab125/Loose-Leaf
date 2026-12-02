-- 20261202_default_reading_time.sql
-- Add a default reading time column to the profiles table.
-- The value is stored in minutes (e.g. 30 = 30 minutes).

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS default_reading_time INTEGER NOT NULL DEFAULT 30;

COMMIT;
