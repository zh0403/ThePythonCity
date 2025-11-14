alter table public.game_sessions
  add column if not exists current_turn_index integer not null default 0,
  add column if not exists current_phase text not null default 'idle',
  add column if not exists phase_started_at timestamptz,
  add column if not exists phase_duration integer not null default 0,
  add column if not exists phase_state_id uuid not null default gen_random_uuid(),
  add column if not exists last_roll integer,
  add column if not exists phase_payload jsonb;
