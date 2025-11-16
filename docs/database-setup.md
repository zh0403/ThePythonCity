# Database Setup Guide

This guide provides detailed instructions for setting up the PostgreSQL database in Supabase for The Python City game.

## Prerequisites

1. A Supabase account (sign up at https://supabase.com)
2. A Supabase project created
3. Access to the Supabase SQL Editor

## Quick Setup

1. **Access Supabase SQL Editor**
   - Log in to your Supabase dashboard
   - Select your project
   - Navigate to **SQL Editor** in the left sidebar
   - Click **New Query**

2. **Execute the Complete Schema**
   - Open `supabase/schema.sql` from this repository
   - Copy the entire contents
   - Paste into the SQL Editor
   - Click **Run** or press `Ctrl+Enter` (Windows) / `Cmd+Enter` (Mac)

3. **Verify Tables Created**
   - Go to **Table Editor** in Supabase
   - Verify all 7 tables are created:
     - `players`
     - `game_sessions`
     - `user_game_sessions`
     - `properties`
     - `player_properties`
     - `questions`
     - `answers`

## Database Schema Overview

### Table: `players`
Stores user account information.

| Column | Type | Description |
|--------|------|-------------|
| `player_ID` | UUID | Primary key, unique identifier |
| `username` | TEXT | Unique username |
| `email` | TEXT | Unique email address |
| `password_hash` | TEXT | Bcrypt hashed password |
| `register_time` | TIMESTAMPTZ | Registration timestamp |

### Table: `game_sessions`
Stores game session information with turn state management.

| Column | Type | Description |
|--------|------|-------------|
| `session_ID` | UUID | Primary key |
| `session_code` | TEXT | Unique 6-character join code |
| `status` | TEXT | `'waiting'`, `'active'`, or `'ended'` |
| `public_pool` | INTEGER | Accumulated penalty money |
| `host_ID` | UUID | Reference to host player |
| `current_turn_index` | INTEGER | Current player's turn index |
| `current_phase` | TEXT | Current game phase |
| `phase_started_at` | TIMESTAMPTZ | Phase start time |
| `phase_duration` | INTEGER | Phase duration in seconds |
| `phase_state_id` | UUID | Unique phase state identifier |
| `last_roll` | INTEGER | Last dice roll result |
| `phase_payload` | JSONB | Phase-specific data |
| `create_time` | TIMESTAMPTZ | Session creation time |

### Table: `user_game_sessions`
Junction table linking players to game sessions. Tracks player state.

| Column | Type | Description |
|--------|------|-------------|
| `player_ID` | UUID | Foreign key to `players` |
| `session_ID` | UUID | Foreign key to `game_sessions` |
| `balance` | INTEGER | Player's current money (default: 1500) |
| `position` | INTEGER | Player's board position (0-43) |

**Primary Key**: (`player_ID`, `session_ID`)

### Table: `properties`
Stores property information for each game session.

| Column | Type | Description |
|--------|------|-------------|
| `property_ID` | UUID | Primary key |
| `session_ID` | UUID | Foreign key to `game_sessions` |
| `property_name` | TEXT | Property name |
| `cost` | INTEGER | Purchase cost |
| `rent` | INTEGER | Base rent amount |
| `tile_number` | INTEGER | Stable board position (0-43) |

### Table: `player_properties`
Tracks property ownership and upgrades.

| Column | Type | Description |
|--------|------|-------------|
| `player_property_ID` | UUID | Primary key |
| `player_ID` | UUID | Foreign key to `players` |
| `property_ID` | UUID | Foreign key to `properties` |
| `houses` | INTEGER | Number of houses (0-4) |
| `hotels` | INTEGER | Number of hotels (0-1) |

### Table: `questions`
Stores quiz questions related to Python programming concepts.

| Column | Type | Description |
|--------|------|-------------|
| `question_ID` | UUID | Primary key |
| `property_ID` | UUID | Foreign key to `properties` (nullable) |
| `question_text` | TEXT | The question text |
| `option_A` | TEXT | Answer option A |
| `option_B` | TEXT | Answer option B |
| `option_C` | TEXT | Answer option C |
| `option_D` | TEXT | Answer option D |
| `correct_answer` | TEXT | Correct answer: `'A'`, `'B'`, `'C'`, or `'D'` |
| `difficulty` | TEXT | `'easy'`, `'medium'`, or `'hard'` |

### Table: `answers`
Stores player answers to quiz questions.

| Column | Type | Description |
|--------|------|-------------|
| `answer_ID` | UUID | Primary key |
| `player_ID` | UUID | Foreign key to `players` |
| `question_ID` | UUID | Foreign key to `questions` |
| `selected_answer` | TEXT | Player's answer: `'A'`, `'B'`, `'C'`, or `'D'` |
| `is_correct` | BOOLEAN | Whether answer was correct |
| `answer_time` | TIMESTAMPTZ | Answer submission time |

## Row Level Security (RLS)

The schema automatically enables RLS on all tables and creates permissive policies for development. 

**⚠️ Important**: In production, you should replace these with proper policies based on user authentication. The current policies allow all operations using the service role key.

## Indexes

The schema includes indexes for optimal query performance:
- Session code lookups
- Property lookups by session and tile number
- Question lookups by property
- Answer lookups by player
- Ownership lookups

## Notes

- **Tile Numbers**: Range from 0-43 (44 tiles total). Tiles wrap around the board.
- **QR Codes**: Tile numbers are stable and used for QR code generation. QR codes are reusable across all game sessions.
- **Game Phases**: `'idle'`, `'dice'`, `'property'`, `'quiz'`, `'rent'`, `'upgrade'`
- **Session Status**: `'waiting'`, `'active'`, `'ended'`
- **Property Ownership**: A property can only be owned by one player at a time.

## Troubleshooting

**Error: "relation already exists"**
- Tables may already exist. The schema uses `CREATE TABLE IF NOT EXISTS`, so this is safe to ignore.

**Error: "permission denied"**
- Make sure you're using the SQL Editor with proper permissions.
- Check that RLS policies are correctly set up.

**Error: "foreign key constraint"**
- Ensure tables are created in the correct order (the schema handles this automatically).

## Next Steps

After setting up the database:

1. Configure environment variables (see main [README.md](../README.md))
2. Seed the database with properties and questions (see `/api/dev/seed` endpoint)
3. Generate QR codes for the physical board (see [QR Code Generation](../scripts/README.md))
