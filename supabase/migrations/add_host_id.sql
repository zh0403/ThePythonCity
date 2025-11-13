ALTER TABLE IF EXISTS public.game_sessions
ADD COLUMN IF NOT EXISTS host_ID uuid REFERENCES public.players(player_ID) ON DELETE SET NULL;
