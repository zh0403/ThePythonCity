<!-- 3e4e389d-ab0b-4713-a18d-0b82bc813d6b 55becca7-1db8-4976-bdf4-d05fb4962e50 -->
# Monopoly: The Python City - Backend Implementation Plan

## Technology Stack

- **Backend**: Next.js API Routes (app/api directory)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT tokens (via Supabase Auth + custom middleware)
- **Password Hashing**: bcrypt (via Supabase Auth)
- **Real-time**: Socket.IO (Phase 6, future)

## Phase 1: Database Setup & Supabase Configuration

### 1.1 Install Dependencies

- Install `@supabase/supabase-js` for Supabase client
- Install `bcryptjs` and `@types/bcryptjs` for password hashing (if needed)
- Install `jsonwebtoken` and `@types/jsonwebtoken` for JWT tokens
- Install `zod` for input validation (already installed)

### 1.2 Supabase Project Setup

- Create Supabase project and obtain:
  - Supabase URL
  - Supabase Anon Key
  - Service Role Key (for server-side operations)
- Create `.env.local` file with environment variables

### 1.3 Database Schema Creation

Create Supabase tables matching the ERD:

- **players** table (player_ID, username, email, password_hash, register_time)
- **game_sessions** table (session_ID, session_name, status, create_time)
- **user_game_sessions** table (player_ID, session_ID, balance, position)
- **properties** table (property_ID, property_name, cost, rent, session_ID)
- **player_properties** table (player_property_ID, player_ID, property_ID, houses, hotels)
- **questions** table (question_ID, question_text, option_A, option_B, option_C, option_D, correct_answer, difficulty, property_ID)
- **answers** table (answer_ID, player_ID, question_ID, selected_answer, is_correct, answer_time)

### 1.4 Supabase Client Setup

- Create `lib/supabase.ts` for server-side Supabase client
- Create `lib/supabase-client.ts` for client-side Supabase client (if needed)
- Set up TypeScript types for database tables

## Phase 2: Authentication System

### 2.1 API Routes for Authentication

- **`app/api/auth/register/route.ts`**: 
  - Validate input (username, email, password)
  - Hash password using bcrypt
  - Insert user into `players` table
  - Return success/error response

- **`app/api/auth/login/route.ts`**:
  - Validate credentials
  - Verify password hash
  - Generate JWT token
  - Return token + user info

- **`app/api/auth/logout/route.ts`**:
  - Invalidate token (if using refresh tokens)
  - Return success response

### 2.2 JWT Middleware

- Create `lib/auth.ts` with:
  - `generateToken()` function
  - `verifyToken()` middleware function
  - `getCurrentUser()` helper function

### 2.3 Update Frontend Authentication

- Update `app/login/page.tsx` to call `/api/auth/login`
- Update `app/register/page.tsx` to call `/api/auth/register`
- Store JWT token in localStorage or cookies
- Add authentication check middleware/component

### 2.4 Protected Routes

- Create `middleware.ts` for route protection
- Redirect unauthenticated users to `/login`
- Protect dashboard, lobby, game, profile pages

## Phase 3: Game Session Management

### 3.1 API Routes for Sessions

- **`app/api/sessions/create/route.ts`**:
  - Authenticate user (JWT check)
  - Generate unique session code
  - Create game session in `game_sessions` table
  - Add creator to `user_game_sessions` table
  - Return session code and session_ID

- **`app/api/sessions/join/route.ts`**:
  - Authenticate user
  - Validate session code exists and is active
  - Check if player already in session
  - Add player to `user_game_sessions` table
  - Return session info

- **`app/api/sessions/[sessionId]/route.ts`**:
  - GET: Retrieve session details with players
  - PUT: Update session status (start game, end game)

### 3.2 Update Frontend Session Pages

- Update `app/page.tsx` (Dashboard) to call create/join APIs
- Update `app/lobby/page.tsx` to fetch session data from API
- Replace mock data with real API calls

## Phase 4: Properties & Questions APIs

### 4.1 Properties API

- **`app/api/properties/route.ts`**:
  - GET: Fetch all properties for a session
  - Accept `session_id` query parameter
  - Return properties with ownership info

- **`app/api/properties/[propertyId]/route.ts`**:
  - GET: Fetch single property details
  - Include owner info if owned

### 4.2 Questions API

- **`app/api/questions/[propertyId]/route.ts`**:
  - GET: Fetch question(s) for a property
  - Return question with options (without correct answer initially)
  - Support multiple questions per property (1:N relationship from ERD)

### 4.3 Update Frontend

- Update game board to fetch properties from API
- Update quiz modal to fetch questions from API
- Replace mock data references

## Phase 5: Game Logic & Answer Submission

### 5.1 Answer Submission API

- **`app/api/answers/route.ts`**:
  - POST: Submit answer to a question
  - Authenticate user
  - Validate answer against correct_answer
  - Insert into `answers` table with is_correct flag
  - Return correctness result + explanation

### 5.2 Property Purchase API

- **`app/api/properties/[propertyId]/purchase/route.ts`**:
  - POST: Purchase property after correct answer
  - Check player balance
  - Deduct cost from balance
  - Create entry in `player_properties` table
  - Update `user_game_sessions` balance

### 5.3 Property Upgrade API

- **`app/api/properties/[propertyId]/upgrade/route.ts`**:
  - POST: Add houses/hotels to owned property
  - Check ownership and balance
  - Update `player_properties` table

### 5.4 Scoreboard API

- **`app/api/scoreboard/[sessionId]/route.ts`**:
  - GET: Fetch all players in session with:
    - Current balance
    - Properties owned
    - Correct answers count
    - Accuracy percentage

### 5.5 Update Game Logic Frontend

- Update `app/game/page.tsx` to:
  - Submit answers via API
  - Handle property purchase flow
  - Update scoreboard from API
  - Replace mock data

## Phase 6: Real-time Features (Future)

### 6.1 Socket.IO Setup

- Install `socket.io` and `socket.io-client`
- Create Socket.IO server integration
- Set up event handlers for:
  - `player_joined`
  - `turn_update`
  - `score_update`
  - `property_update`

### 6.2 Update Frontend for Real-time

- Connect Socket.IO client in game pages
- Listen for real-time updates
- Update UI automatically on events

## File Structure

```
app/
  api/
    auth/
      register/route.ts
      logine.ts
      logout/route.ts
    sessions/
      create/route.ts
      join/route.ts
      [sessionId]/route.ts
    properties/
      route.ts
      [propertyId]/route.ts
      [propertyId]/purchase/route.ts
      [propertyId]/upgrade/route.ts
    questions/
      [propertyId]/route.ts
    answers/
      route.ts
    scoreboard/
      [sessionId]/route.ts
lib/
  supabase.ts
  supabase-client.ts
  auth.ts
  types.ts
middleware.ts
.env.local
```

## Implementation Notes

- Use Supabase Row Level Security (RLS) policies for data protection
- All API routes should validate JWT tokens
- Use Zod schemas for input validation
- Return consistent error response format
- Use TypeScript types throughout
- Handle errors gracefully with try-catch blocks
- Log errors for debugging (without exposing sensitive data)