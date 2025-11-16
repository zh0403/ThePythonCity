-- ============================================
-- THE PYTHON CITY - COMPLETE DATABASE SCHEMA
-- ============================================
-- This file contains the complete database schema including all migrations.
-- Execute this file in your Supabase SQL Editor to set up the database.

-- ============================================
-- TABLE DEFINITIONS
-- ============================================

-- Table: players
-- Stores user account information
CREATE TABLE IF NOT EXISTS public.players (
  player_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  register_time TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: game_sessions
-- Stores game session information with turn state management
CREATE TABLE IF NOT EXISTS public.game_sessions (
  session_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_code TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'waiting',
  public_pool INTEGER NOT NULL DEFAULT 0,
  host_ID UUID REFERENCES public.players(player_ID) ON DELETE SET NULL,
  create_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  current_turn_index INTEGER NOT NULL DEFAULT 0,
  current_phase TEXT NOT NULL DEFAULT 'idle',
  phase_started_at TIMESTAMPTZ,
  phase_duration INTEGER NOT NULL DEFAULT 0,
  phase_state_id UUID NOT NULL DEFAULT gen_random_uuid(),
  last_roll INTEGER,
  phase_payload JSONB
);

-- Table: user_game_sessions
-- Junction table linking players to game sessions
-- Tracks player state within a session (balance, position)
CREATE TABLE IF NOT EXISTS public.user_game_sessions (
  player_ID UUID REFERENCES public.players(player_ID) ON DELETE CASCADE,
  session_ID UUID REFERENCES public.game_sessions(session_ID) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 1500,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_ID, session_ID)
);

-- Table: properties
-- Stores property information for each game session
-- tile_number: Stable position on board (0-43), used for QR codes
CREATE TABLE IF NOT EXISTS public.properties (
  property_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_ID UUID REFERENCES public.game_sessions(session_ID) ON DELETE CASCADE,
  property_name TEXT NOT NULL,
  cost INTEGER NOT NULL,
  rent INTEGER NOT NULL,
  tile_number INTEGER -- Stable position on board (0-43), used for QR codes
);

-- Table: player_properties
-- Junction table tracking property ownership and upgrades
CREATE TABLE IF NOT EXISTS public.player_properties (
  player_property_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_ID UUID REFERENCES public.players(player_ID) ON DELETE CASCADE NOT NULL,
  property_ID UUID REFERENCES public.properties(property_ID) ON DELETE CASCADE NOT NULL,
  houses INTEGER NOT NULL DEFAULT 0,
  hotels INTEGER NOT NULL DEFAULT 0
);

-- Table: questions
-- Stores quiz questions related to Python Control Flow
-- property_ID can be null for general questions
CREATE TABLE IF NOT EXISTS public.questions (
  question_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_ID UUID REFERENCES public.properties(property_ID) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  option_A TEXT NOT NULL,
  option_B TEXT NOT NULL,
  option_C TEXT NOT NULL,
  option_D TEXT NOT NULL,
  correct_answer TEXT NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard'))
);

-- Table: answers
-- Stores player answers to quiz questions
CREATE TABLE IF NOT EXISTS public.answers (
  answer_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_ID UUID REFERENCES public.players(player_ID) ON DELETE CASCADE NOT NULL,
  question_ID UUID REFERENCES public.questions(question_ID) ON DELETE CASCADE NOT NULL,
  selected_answer TEXT NOT NULL CHECK (selected_answer IN ('A', 'B', 'C', 'D')),
  is_correct BOOLEAN NOT NULL,
  answer_time TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Index for faster session lookups by code
CREATE INDEX IF NOT EXISTS idx_game_sessions_code ON public.game_sessions(session_code);

-- Index for faster property lookups by session and tile number
CREATE INDEX IF NOT EXISTS idx_properties_tile_number ON public.properties(session_ID, tile_number);

-- Index for faster property lookups by session
CREATE INDEX IF NOT EXISTS idx_properties_session ON public.properties(session_ID);

-- Index for faster question lookups by property
CREATE INDEX IF NOT EXISTS idx_questions_property ON public.questions(property_ID);

-- Index for faster answer lookups by player
CREATE INDEX IF NOT EXISTS idx_answers_player ON public.answers(player_ID);

-- Indexes for faster ownership lookups
CREATE INDEX IF NOT EXISTS idx_player_properties_player ON public.player_properties(player_ID);
CREATE INDEX IF NOT EXISTS idx_player_properties_property ON public.player_properties(property_ID);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================
-- Enable RLS on all tables for security
-- Note: In production, create proper policies based on user authentication

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

-- For development: Allow all operations (using service role key)
-- In production, create proper policies based on user authentication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'players' AND policyname = 'Allow all operations'
  ) THEN
    CREATE POLICY "Allow all operations" ON public.players FOR ALL USING (true);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'game_sessions' AND policyname = 'Allow all operations'
  ) THEN
    CREATE POLICY "Allow all operations" ON public.game_sessions FOR ALL USING (true);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'user_game_sessions' AND policyname = 'Allow all operations'
  ) THEN
    CREATE POLICY "Allow all operations" ON public.user_game_sessions FOR ALL USING (true);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'properties' AND policyname = 'Allow all operations'
  ) THEN
    CREATE POLICY "Allow all operations" ON public.properties FOR ALL USING (true);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'player_properties' AND policyname = 'Allow all operations'
  ) THEN
    CREATE POLICY "Allow all operations" ON public.player_properties FOR ALL USING (true);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'questions' AND policyname = 'Allow all operations'
  ) THEN
    CREATE POLICY "Allow all operations" ON public.questions FOR ALL USING (true);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'answers' AND policyname = 'Allow all operations'
  ) THEN
    CREATE POLICY "Allow all operations" ON public.answers FOR ALL USING (true);
  END IF;
END $$;

-- ============================================
-- NOTES
-- ============================================
-- 
-- Tile Numbers: 0-43 (44 tiles total)
-- - Tiles wrap around the board (43 -> 0)
-- - tile_number is stable and used for QR codes
-- - QR codes are reusable across all game sessions
--
-- Game Phases:
-- - 'idle': No active phase
-- - 'dice': Waiting for dice roll
-- - 'property': Resolving property/tile action
-- - 'quiz': Answering quiz question
-- - 'rent': Processing rent payment
-- - 'upgrade': Upgrading property
--
-- Session Status:
-- - 'waiting': Session created, waiting for players
-- - 'active': Game has started
-- - 'ended': Game has finished
--
-- Property Ownership:
-- - A property can only be owned by one player at a time
-- - Houses: 0-4 (monopoly rules)
-- - Hotels: 0-1 (can only have 1 hotel per property)
--
-- Questions:
-- - property_ID can be null for general questions
-- - Multiple questions per property are supported (1:N relationship)
-- - Difficulty levels: 'easy', 'medium', 'hard'
-- - Correct answer must be one of: 'A', 'B', 'C', 'D'
