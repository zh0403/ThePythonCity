-- Migration: Add public_pool column to game_sessions table
-- This column tracks the accumulated penalty money from wrong quiz answers and timeouts

ALTER TABLE IF EXISTS public.game_sessions
ADD COLUMN IF NOT EXISTS public_pool INTEGER NOT NULL DEFAULT 0;

-- Add a comment to document the column
COMMENT ON COLUMN public.game_sessions.public_pool IS 'Accumulated penalty money from wrong quiz answers and timeouts. Can be claimed by players via chance/community cards.';

