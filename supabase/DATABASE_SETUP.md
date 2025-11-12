# Database Setup Guide for Monopoly: The Python City

This guide provides detailed instructions for setting up the PostgreSQL database in Supabase for the Monopoly: The Python City game.

## Prerequisites

1. A Supabase account (sign up at https://supabase.com)
2. A Supabase project created
3. Access to the Supabase SQL Editor

## Step 1: Access Supabase SQL Editor

1. Log in to your Supabase dashboard
2. Select your project
3. Navigate to **SQL Editor** in the left sidebar
4. Click **New Query**

## Step 2: Execute the Schema

Copy and paste the complete SQL schema below into the SQL Editor and execute it.

---

## Complete Database Schema

### Table 1: `players`

Stores user account information.

| Column Name | Data Type | Constraints | Default Value | Description |
|-------------|-----------|-------------|---------------|-------------|
| `player_ID` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique identifier for each player |
| `username` | `text` | UNIQUE, NOT NULL | - | Player's username (must be unique) |
| `email` | `text` | UNIQUE, NOT NULL | - | Player's email address (must be unique) |
| `password_hash` | `text` | NOT NULL | - | Bcrypt hashed password |
| `register_time` | `timestamptz` | NOT NULL | `now()` | Timestamp when player registered |

**Relationships:**
- Referenced by: `user_game_sessions.player_ID`, `player_properties.player_ID`, `answers.player_ID`

---

### Table 2: `game_sessions`

Stores game session information.

| Column Name | Data Type | Constraints | Default Value | Description |
|-------------|-----------|-------------|---------------|-------------|
| `session_ID` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique identifier for each game session |
| `session_name` | `text` | NULL | - | Optional name for the session |
| `session_code` | `text` | UNIQUE | - | 6-character code for joining sessions |
| `status` | `text` | NOT NULL | `'waiting'` | Session status: `'waiting'`, `'in-progress'`, or `'ended'` |
| `create_time` | `timestamptz` | NOT NULL | `now()` | Timestamp when session was created |

**Relationships:**
- Referenced by: `user_game_sessions.session_ID`, `properties.session_ID`

**Valid Status Values:**
- `'waiting'` - Session created, waiting for players
- `'in-progress'` - Game has started
- `'ended'` - Game has finished

---

### Table 3: `user_game_sessions`

Junction table linking players to game sessions. Tracks player state within a session.

| Column Name | Data Type | Constraints | Default Value | Description |
|-------------|-----------|-------------|---------------|-------------|
| `player_ID` | `uuid` | PRIMARY KEY (composite), FOREIGN KEY | - | References `players.player_ID` |
| `session_ID` | `uuid` | PRIMARY KEY (composite), FOREIGN KEY | - | References `game_sessions.session_ID` |
| `balance` | `integer` | NOT NULL | `1500` | Player's current money balance |
| `position` | `integer` | NOT NULL | `0` | Player's current position on the board (0-39) |

**Primary Key:**
- Composite: (`player_ID`, `session_ID`)

**Relationships:**
- Foreign Key: `player_ID` → `players.player_ID` (CASCADE DELETE)
- Foreign Key: `session_ID` → `game_sessions.session_ID` (CASCADE DELETE)

**Note:** This table implements a many-to-many relationship between players and game sessions.

---

### Table 4: `properties`

Stores property information for each game session.

| Column Name | Data Type | Constraints | Default Value | Description |
|-------------|-----------|-------------|---------------|-------------|
| `property_ID` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique identifier for each property |
| `session_ID` | `uuid` | FOREIGN KEY, NOT NULL | - | References `game_sessions.session_ID` |
| `property_name` | `text` | NOT NULL | - | Name of the property (e.g., "Variable Valley") |
| `cost` | `integer` | NOT NULL | - | Purchase cost of the property |
| `rent` | `integer` | NOT NULL | - | Base rent amount |

**Relationships:**
- Foreign Key: `session_ID` → `game_sessions.session_ID` (CASCADE DELETE)
- Referenced by: `player_properties.property_ID`, `questions.property_ID`

**Note:** Properties are session-specific. Each game session can have its own set of properties.

---

### Table 5: `player_properties`

Junction table tracking property ownership and upgrades.

| Column Name | Data Type | Constraints | Default Value | Description |
|-------------|-----------|-------------|---------------|-------------|
| `player_property_ID` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique identifier for each ownership record |
| `player_ID` | `uuid` | FOREIGN KEY, NOT NULL | - | References `players.player_ID` |
| `property_ID` | `uuid` | FOREIGN KEY, NOT NULL | - | References `properties.property_ID` |
| `houses` | `integer` | NOT NULL | `0` | Number of houses (0-4) |
| `hotels` | `integer` | NOT NULL | `0` | Number of hotels (0-1) |

**Relationships:**
- Foreign Key: `player_ID` → `players.player_ID` (CASCADE DELETE)
- Foreign Key: `property_ID` → `properties.property_ID` (CASCADE DELETE)

**Business Rules:**
- `houses`: Range 0-4 (monopoly rules)
- `hotels`: Range 0-1 (can only have 1 hotel per property)
- A property can only be owned by one player at a time

---

### Table 6: `questions`

Stores quiz questions related to Python Control Flow, linked to properties.

| Column Name | Data Type | Constraints | Default Value | Description |
|-------------|-----------|-------------|---------------|-------------|
| `question_ID` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique identifier for each question |
| `property_ID` | `uuid` | FOREIGN KEY, NOT NULL | - | References `properties.property_ID` |
| `question_text` | `text` | NOT NULL | - | The question text |
| `option_A` | `text` | NOT NULL | - | Answer option A |
| `option_B` | `text` | NOT NULL | - | Answer option B |
| `option_C` | `text` | NOT NULL | - | Answer option C |
| `option_D` | `text` | NOT NULL | - | Answer option D |
| `correct_answer` | `text` | NOT NULL, CHECK | - | Correct answer: `'A'`, `'B'`, `'C'`, or `'D'` |
| `difficulty` | `text` | NOT NULL, CHECK | - | Difficulty level: `'easy'`, `'medium'`, or `'hard'` |

**Relationships:**
- Foreign Key: `property_ID` → `properties.property_ID` (CASCADE DELETE)
- Referenced by: `answers.question_ID`

**Constraints:**
- `correct_answer` CHECK: Must be one of `'A'`, `'B'`, `'C'`, `'D'`
- `difficulty` CHECK: Must be one of `'easy'`, `'medium'`, `'hard'`

**Note:** The ERD shows a 1:N relationship, but the schema supports multiple questions per property.

---

### Table 7: `answers`

Stores player answers to quiz questions.

| Column Name | Data Type | Constraints | Default Value | Description |
|-------------|-----------|-------------|---------------|-------------|
| `answer_ID` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique identifier for each answer |
| `player_ID` | `uuid` | FOREIGN KEY, NOT NULL | - | References `players.player_ID` |
| `question_ID` | `uuid` | FOREIGN KEY, NOT NULL | - | References `questions.question_ID` |
| `selected_answer` | `text` | NOT NULL, CHECK | - | Player's selected answer: `'A'`, `'B'`, `'C'`, or `'D'` |
| `is_correct` | `boolean` | NOT NULL | - | Whether the answer was correct |
| `answer_time` | `timestamptz` | NOT NULL | `now()` | Timestamp when answer was submitted |

**Relationships:**
- Foreign Key: `player_ID` → `players.player_ID` (CASCADE DELETE)
- Foreign Key: `question_ID` → `questions.question_ID` (CASCADE DELETE)

**Constraints:**
- `selected_answer` CHECK: Must be one of `'A'`, `'B'`, `'C'`, `'D'`

**Note:** This table tracks all answer attempts, allowing analysis of player performance over time.

---

## Complete SQL Schema

```sql
-- ============================================
-- MONOPOLY: THE PYTHON CITY - DATABASE SCHEMA
-- ============================================

-- Table 1: Players
CREATE TABLE IF NOT EXISTS public.players (
  player_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  register_time TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 2: Game Sessions
CREATE TABLE IF NOT EXISTS public.game_sessions (
  session_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_name TEXT,
  session_code TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'waiting',
  create_time TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 3: User Game Sessions (Junction Table)
CREATE TABLE IF NOT EXISTS public.user_game_sessions (
  player_ID UUID REFERENCES public.players(player_ID) ON DELETE CASCADE,
  session_ID UUID REFERENCES public.game_sessions(session_ID) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 1500,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_ID, session_ID)
);

-- Table 4: Properties
CREATE TABLE IF NOT EXISTS public.properties (
  property_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_ID UUID REFERENCES public.game_sessions(session_ID) ON DELETE CASCADE NOT NULL,
  property_name TEXT NOT NULL,
  cost INTEGER NOT NULL,
  rent INTEGER NOT NULL
);

-- Table 5: Player Properties (Ownership)
CREATE TABLE IF NOT EXISTS public.player_properties (
  player_property_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_ID UUID REFERENCES public.players(player_ID) ON DELETE CASCADE NOT NULL,
  property_ID UUID REFERENCES public.properties(property_ID) ON DELETE CASCADE NOT NULL,
  houses INTEGER NOT NULL DEFAULT 0,
  hotels INTEGER NOT NULL DEFAULT 0
);

-- Table 6: Questions
CREATE TABLE IF NOT EXISTS public.questions (
  question_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_ID UUID REFERENCES public.properties(property_ID) ON DELETE CASCADE NOT NULL,
  question_text TEXT NOT NULL,
  option_A TEXT NOT NULL,
  option_B TEXT NOT NULL,
  option_C TEXT NOT NULL,
  option_D TEXT NOT NULL,
  correct_answer TEXT NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard'))
);

-- Table 7: Answers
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

-- Index for faster property lookups by session
CREATE INDEX IF NOT EXISTS idx_properties_session ON public.properties(session_ID);

-- Index for faster question lookups by property
CREATE INDEX IF NOT EXISTS idx_questions_property ON public.questions(property_ID);

-- Index for faster answer lookups by player
CREATE INDEX IF NOT EXISTS idx_answers_player ON public.answers(player_ID);

-- Index for faster ownership lookups
CREATE INDEX IF NOT EXISTS idx_player_properties_player ON public.player_properties(player_ID);
CREATE INDEX IF NOT EXISTS idx_player_properties_property ON public.player_properties(property_ID);
```

---

## Step 3: Verify Tables Created

After executing the schema:

1. Go to **Table Editor** in Supabase
2. Verify all 7 tables are created:
   - `players`
   - `game_sessions`
   - `user_game_sessions`
   - `properties`
   - `player_properties`
   - `questions`
   - `answers`

---

## Step 4: Configure Row Level Security (RLS)

For security, you should set up Row Level Security policies. Execute the following in SQL Editor:

```sql
-- Enable RLS on all tables
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

-- For now, allow all operations (you can restrict this later)
-- This is needed because the API uses service role key
-- In production, create proper policies based on user authentication
CREATE POLICY "Allow all operations" ON public.players FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.game_sessions FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.user_game_sessions FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.properties FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.player_properties FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.questions FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.answers FOR ALL USING (true);
```

**Note:** For production, replace these permissive policies with proper authentication-based policies.

---

## Step 5: Get Your Supabase Credentials

1. Go to **Settings** → **API** in Supabase
2. Copy the following values:
   - **Project URL** → This is your `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → This is your `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → This is your `SUPABASE_SERVICE_ROLE_KEY` (keep this secret!)

3. Create a `.env.local` file in your project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
JWT_SECRET=your-random-secret-key-here-change-me
```

---

## Step 6: Test Database Connection

You can test the connection by:

1. Running the dev server: `pnpm dev`
2. Attempting to register a new user
3. Check Supabase Table Editor to see if the user appears in the `players` table

---

## Entity Relationship Summary

```
players (1) ──< (N) user_game_sessions (N) >── (1) game_sessions
  │                                                      │
  │                                                      │
  └──< (N) player_properties (N) >── properties (N) >──┘
                                 │
                                 │
                          questions (1)
                                 │
                                 │
                          answers (N)
```

---

## Common Issues and Solutions

### Issue: "relation does not exist"
**Solution:** Make sure you executed the schema in the correct database (usually `public` schema).

### Issue: "permission denied"
**Solution:** Check that RLS policies are set correctly, or temporarily disable RLS for development.

### Issue: "duplicate key value violates unique constraint"
**Solution:** The username or email already exists. Use a different value.

### Issue: "foreign key constraint fails"
**Solution:** Ensure referenced records exist before creating foreign key relationships.

---

## Next Steps

1. Seed sample data (properties, questions) for testing
2. Set up proper RLS policies for production
3. Create database functions/triggers if needed
4. Set up database backups

---

## Database Maintenance

- **Backups:** Supabase automatically backs up your database daily
- **Monitoring:** Check Supabase dashboard for query performance
- **Indexes:** Additional indexes can be added based on query patterns

---

**Last Updated:** 2025-01-XX
**Version:** 1.0

