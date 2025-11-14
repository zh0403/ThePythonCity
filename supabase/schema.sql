-- Players
create table if not exists public.players (
  player_ID uuid primary key default gen_random_uuid(),
  username text unique not null,
  email text unique not null,
  password_hash text not null,
  register_time timestamptz not null default now()
);

-- Game sessions
create table if not exists public.game_sessions (
  session_ID uuid primary key default gen_random_uuid(),
  session_code text unique,
  status text not null default 'waiting',
  public_pool integer not null default 0,
  host_ID uuid references public.players(player_ID) on delete set null,
  create_time timestamptz not null default now(),
  current_turn_index integer not null default 0,
  current_phase text not null default 'idle',
  phase_started_at timestamptz,
  phase_duration integer not null default 0,
  phase_state_id uuid not null default gen_random_uuid(),
  last_roll integer,
  phase_payload jsonb
);

-- User-game-session junction
create table if not exists public.user_game_sessions (
  player_ID uuid references public.players(player_ID) on delete cascade,
  session_ID uuid references public.game_sessions(session_ID) on delete cascade,
  balance integer not null default 1500,
  position integer not null default 0,
  primary key (player_ID, session_ID)
);

-- Properties (per session)
create table if not exists public.properties (
  property_ID uuid primary key default gen_random_uuid(),
  session_ID uuid references public.game_sessions(session_ID) on delete cascade,
  property_name text not null,
  cost integer not null,
  rent integer not null,
  tile_number integer -- Stable position on board (0-43), used for QR codes
);

-- Index for faster lookups by session and tile number
-- Using quoted identifier for case-sensitive column name
create index if not exists idx_properties_tile_number on public.properties("session_ID", tile_number);

-- Player properties (ownership)
create table if not exists public.player_properties (
  player_property_ID uuid primary key default gen_random_uuid(),
  player_ID uuid references public.players(player_ID) on delete cascade,
  property_ID uuid references public.properties(property_ID) on delete cascade,
  houses integer not null default 0,
  hotels integer not null default 0
);

-- Questions (1:1 to property, but allow future 1:N)
-- property_ID can be null for general questions
create table if not exists public.questions (
  question_ID uuid primary key default gen_random_uuid(),
  property_ID uuid references public.properties(property_ID) on delete cascade,
  question_text text not null,
  option_A text not null,
  option_B text not null,
  option_C text not null,
  option_D text not null,
  correct_answer text not null check (correct_answer in ('A','B','C','D')),
  difficulty text not null check (difficulty in ('easy','medium','hard'))
);

-- Make property_ID nullable to allow general questions
ALTER TABLE public.questions 
ALTER COLUMN property_ID DROP NOT NULL;

-- Answers (attempts)
create table if not exists public.answers (
  answer_ID uuid primary key default gen_random_uuid(),
  player_ID uuid references public.players(player_ID) on delete cascade,
  question_ID uuid references public.questions(question_ID) on delete cascade,
  selected_answer text not null check (selected_answer in ('A','B','C','D')),
  is_correct boolean not null,
  answer_time timestamptz not null default now()
);

-- Indexes for performance
create index if not exists idx_game_sessions_code on public.game_sessions(session_code);
create index if not exists idx_properties_session on public.properties(session_ID);
create index if not exists idx_questions_property on public.questions(property_ID);
create index if not exists idx_answers_player on public.answers(player_ID);
create index if not exists idx_player_properties_player on public.player_properties(player_ID);
create index if not exists idx_player_properties_property on public.player_properties(property_ID);

