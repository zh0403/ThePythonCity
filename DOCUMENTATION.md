# The Python City - Technical Documentation & User Guide

## Table of Contents

1. [Implementation](#10-implementation)
   - [1.1 Project Structure](#11-project-structure)
   - [1.2 Main Components](#12-main-components)
   - [1.3 Database Setup](#13-database-setup)
   - [1.4 Server Configuration](#14-server-configuration)
   - [1.5 Core Functional Modules](#15-core-functional-modules)
   - [1.6 API Routes or Endpoints](#16-api-routes-or-endpoints)
   - [1.7 Configuration Files](#17-configuration-files)

2. [User Guidance](#20-user-guidance)
   - [2.1 Getting Started](#21-getting-started)
   - [2.2 Game Setup](#22-game-setup)
   - [2.3 Playing the Game](#23-playing-the-game)
   - [2.4 User Interface Components](#24-user-interface-components)

---

## 1.0 Implementation

### 1.1 Project Structure

The Python City is built using **Next.js 16** (App Router) with **TypeScript** and follows a modular architecture:

```
ThePythonCity/
├── app/                          # Next.js App Router pages
│   ├── api/                      # API routes (backend endpoints)
│   │   ├── auth/                 # Authentication endpoints
│   │   ├── sessions/             # Game session management
│   │   ├── turns/                # Turn and game state management
│   │   ├── properties/           # Property purchase/upgrade
│   │   ├── tiles/                # Special tile handlers (chance, tax)
│   │   └── ...
│   ├── game/                     # Main game page
│   ├── lobby/                    # Pre-game lobby
│   ├── login/                    # User authentication
│   ├── register/                 # User registration
│   ├── profile/                  # User profile management
│   └── ...
├── components/                   # React components
│   ├── game-board.tsx            # Virtual board rendering
│   ├── player-view.tsx           # Player-specific UI
│   ├── qr-scanner.tsx            # QR code scanning
│   ├── quiz-api-modal.tsx        # Quiz question modal
│   └── ...
├── lib/                          # Utility libraries
│   ├── board-tiles.ts            # Board tile definitions (44 tiles)
│   ├── device-role.ts            # Multi-device role detection
│   ├── auth.ts                   # JWT authentication
│   ├── supabase.ts               # Database client
│   └── ...
├── supabase/                     # Database schema
│   └── schema.sql                # Complete database schema
├── scripts/                       # Utility scripts
│   └── generate-qr-images.js     # QR code generation
├── public/                       # Static assets
│   └── logo.png                  # Game logo
└── qr-codes/                     # Generated QR code images
```

**Key Technologies:**
- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Supabase (PostgreSQL)
- **Authentication**: JWT tokens, bcrypt password hashing
- **Real-time**: Supabase Realtime subscriptions
- **QR Codes**: `qrcode` library for generation, `@yudiel/react-qr-scanner` for scanning

### 1.2 Main Components

#### 1.2.1 Game Board Component (`components/game-board.tsx`)

**Source Code:**

```typescript
// Purpose: Defines board tile data structure and side lengths
// lib/board-tiles.ts (lines 395-407)
export const BOARD_SIDE_LENGTHS = {
  left: LEFT_COLUMN_TILES.length,
  top: TOP_ROW_TILES.length,
  right: RIGHT_COLUMN_TILES.length,
  bottom: BOTTOM_ROW_TILES.length,
}
export const BOARD_TILES: BoardTile[] = BOARD_SIDES.flat().map((tile, index) => ({
  tileNumber: index,
  ...tile,
}))
export const TOTAL_TILES = BOARD_TILES.length
```

```typescript
// Purpose: Groups players by position for token stacking on tiles
// components/game-board.tsx (lines 23-35)
export function GameBoard({ players, currentPlayerId }: GameBoardProps) {
  const playersByPosition = useMemo(() => {
    const grouped = new Map<number, Array<Player & { playerIndex: number }>>()
    players.forEach((player, index) => {
      const pos = player.position ?? 0
      if (!grouped.has(pos)) {
        grouped.set(pos, [])
      }
      grouped.get(pos)!.push({ ...player, playerIndex: index })
    })
    return grouped
  }, [players])
```

```typescript
// Purpose: Renders individual tile with styling based on tile type
// components/game-board.tsx (lines 37-145)
const renderTile = (tile: BoardTile) => {
  const isCorner = tile.type === "corner"
  const isChance = tile.type === "chance"
  const isRailroad = tile.type === "railroad"
  const isUtility = tile.type === "utility"
  const isTax = tile.type === "tax"
  const playersOnTile = playersByPosition.get(tile.tileNumber) || []
  const colorBarColor = tile.colorGroup ? getColorGroupColor(tile.colorGroup) : undefined
  const specialColorBar = isChance || isRailroad || isUtility || isTax ? "#9ca3af" : undefined
  const hasColorBar = colorBarColor || specialColorBar
  const backgroundColor = isCorner ? "#6366f1" : "#ffffff"

  return (
    <div style={{
      width: "100%",
      height: "100%",
      aspectRatio: "1",
      backgroundColor,
      color: isCorner ? "#ffffff" : "#1a1a1a",
      // ... pixel-art styling
    }}>
      {hasColorBar && (
        <div style={{
          position: "absolute",
          top: 0,
          height: "10px",
          backgroundColor: colorBarColor || specialColorBar,
        }} />
      )}
      <div>{tile.name}</div>
      {tile.concept && <div>{tile.concept}</div>}
      {tile.cost && <div>${tile.cost}</div>}
      {playersOnTile.map((player) => (
        <PlayerToken key={player.player_ID} ... />
      ))}
    </div>
  )
}
```

```typescript
// Purpose: Splits tile array into four sides for board layout positioning
// components/game-board.tsx (lines 147-157)
const leftEnd = BOARD_SIDE_LENGTHS.left
const topEnd = leftEnd + BOARD_SIDE_LENGTHS.top
const rightEnd = topEnd + BOARD_SIDE_LENGTHS.right

const side1 = [...BOARD_TILES.slice(0, leftEnd)].reverse()
const side2 = BOARD_TILES.slice(leftEnd, topEnd)
const side3 = BOARD_TILES.slice(topEnd, rightEnd)
const side4 = BOARD_TILES.slice(rightEnd)
```

```typescript
// Purpose: Creates CSS Grid container for 15×9 board layout
// components/game-board.tsx (lines 173-190)
<div style={{
  display: "grid",
  gridTemplateColumns: "repeat(15, 1fr)",
  gridTemplateRows: "repeat(9, 1fr)",
  gap: "2px",
  backgroundColor: "#e5e7eb",
  padding: "2px",
  border: "4px solid #1a1a1a",
}}>
  {/* Tiles rendered at calculated grid positions */}
</div>
```

**Explanation:**

The Game Board component renders a 15×9 CSS Grid layout representing the physical board. Tile data comes from `lib/board-tiles.ts`, which defines all 44 tiles with their properties. The component groups players by position for token stacking, then splits tiles into four sides (left, top, right, bottom) following clockwise order. Each tile is rendered with pixel-art styling: corners use purple backgrounds, properties show color-coded bars, and special tiles (chance, railroad, utility, tax) display grey bars. The `renderTile` function determines visual appearance based on tile type, while positioning logic calculates grid coordinates to evenly distribute tiles across each side, with the bottom row reversed to render right-to-left.

#### 1.2.2 Player View Component (`components/player-view.tsx`)

**Source Code:**

```typescript
// Purpose: Defines props interface for Player View component
// components/player-view.tsx (lines 34-51)
interface PlayerViewProps {
  player: Player | null
  playerIndex: number
  sessionCode: string
  publicPool: number
  currentTurnIndex: number
  turnPhase: TimerPhase
  lastRoll: number | null
  timerState: {
    phase: TimerPhase
    timeLeft: number
    isRunning: boolean
  }
  isMyTurn: boolean
  onDiceSubmit: (roll: number) => void
  onScan: (text: string) => void
  onQuizAnswered: (isCorrect: boolean) => void
  onPurchase: () => void
  onSkipPurchase: () => void
  quizPassed: boolean
  isPurchasing: boolean
}
```

```typescript
// Purpose: Main Player View component with conditional UI rendering based on turn phase
// components/player-view.tsx (lines 53-385)
export function PlayerView({ 
  player, 
  isMyTurn, 
  turnPhase, 
  onDiceSubmit, 
  onScan, 
  onPurchase,
  quizPassed,
  isPurchasing,
  ...props 
}: PlayerViewProps) {
  const [diceInput, setDiceInput] = useState("")
  const [showScanner, setShowScanner] = useState(false)

  const handleDiceSubmit = (e: FormEvent) => {
    e.preventDefault()
    const roll = parseInt(diceInput)
    if (roll >= 2 && roll <= 12) {
      onDiceSubmit(roll)
      setDiceInput("")
    }
  }

  return (
    <div>
      {/* Balance and position display */}
      <div>Balance: ${player?.balance ?? 0}</div>
      <div>Position: {player?.position ?? 0}</div>
      
      {/* Properties grid */}
      <div>
        {player?.properties.map((prop) => (
          <div key={prop.property_ID}>
            {/* Property visualization with houses/hotels */}
          </div>
        ))}
      </div>

      {/* Dice input */}
      {isMyTurn && turnPhase === "dice" && (
        <form onSubmit={handleDiceSubmit}>
          <input 
            type="number" 
            min="2" 
            max="12" 
            value={diceInput}
            onChange={(e) => setDiceInput(e.target.value)}
          />
          <button type="submit">ROLL</button>
        </form>
      )}

      {/* QR Scanner */}
      {isMyTurn && turnPhase === "property" && showScanner && (
        <QRScanner onDecode={onScan} onClose={() => setShowScanner(false)} />
      )}

      {/* Purchase option */}
      {isMyTurn && quizPassed && !isPurchasing && (
        <button onClick={onPurchase}>PURCHASE</button>
      )}
    </div>
  )
}
```

**Explanation:**

The Player View component provides a mobile-optimized interface for individual players. It receives player data and game state as props, managing local UI state for dice input and scanner visibility. The component conditionally renders UI elements based on the current turn phase: dice input appears during the dice phase, QR scanner activates during property resolution, and purchase options display after a successful quiz. All user actions are communicated to the parent Game Page component through callback functions, which then update the game state via API calls.

#### 1.2.3 QR Scanner Component (`components/qr-scanner.tsx`)

**Source Code:**

```typescript
// Purpose: Opens popup window for QR scanning and handles communication via postMessage
// components/qr-scanner.tsx (lines 5-96)
export function QRScanner({ onDecode, onClose, roomId }: { 
  onDecode: (text: string) => void
  onClose: () => void
  roomId?: string 
}) {
  const popupRef = useRef<Window | null>(null)
  const hasOpenedRef = useRef(false)
  const onDecodeRef = useRef(onDecode)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    if (hasOpenedRef.current) return
    if (popupRef.current && !popupRef.current.closed) return

    hasOpenedRef.current = true

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (event.data.type === "QR_SCANNED") {
        const scannedValue = event.data.data
        if (scannedValue) {
          onDecodeRef.current(scannedValue)
        }
        onCloseRef.current()
      } else if (event.data.type === "QR_SCANNER_CLOSED") {
        onCloseRef.current()
      }
    }

    window.addEventListener("message", handleMessage)

    const width = 500
    const height = 700
    const left = window.screen.width / 2 - width / 2
    const top = window.screen.height / 2 - height / 2

    const popup = window.open(
      `/scanner${roomId ? `?roomId=${encodeURIComponent(roomId)}` : ""}`,
      "QRScanner",
      `width=${width},height=${height},left=${left},top=${top},resizable=yes`
    )

    if (popup) {
      popupRef.current = popup
    } else {
      alert("Please allow popups for this site to use the QR scanner.")
      onCloseRef.current()
      hasOpenedRef.current = false
    }

    return () => {
      window.removeEventListener("message", handleMessage)
      if (popup && !popup.closed) {
        popup.close()
      }
      hasOpenedRef.current = false
      popupRef.current = null
    }
  }, [])

  return null
}
```

**Explanation:**

The QR Scanner component opens a popup window containing a dedicated scanner page (`/scanner`). It uses React refs to prevent multiple popups and maintains callback references. The component listens for `postMessage` events from the popup window, extracting scanned QR code data and passing it to the parent via the `onDecode` callback. The popup is centered on screen and includes cleanup logic to close the window and remove event listeners when the component unmounts. This design allows the scanner to work independently while maintaining communication with the parent component.

#### 1.2.4 Quiz Modal Component (`components/quiz-api-modal.tsx`)

**Source Code:**

```typescript
// Purpose: Fetches quiz question from API when component mounts
// components/quiz-api-modal.tsx (lines 15-58)
export function QuizApiModal({
  propertyId,
  onClose,
  onAnswered,
  roomId,
}: {
  propertyId: string
  onClose: () => void
  onAnswered: (isCorrect: boolean) => void
  roomId?: string
}) {
  const [loading, setLoading] = useState(true)
  const [question, setQuestion] = useState<Question | null>(null)
  const [selected, setSelected] = useState<"A" | "B" | "C" | "D" | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<boolean | null>(null)

  useEffect(() => {
    (async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/questions/${propertyId}`)
        const data = await res.json()
        if (!res.ok) throw new Error(data?.message || "Failed to fetch question")
        if (!data.question) throw new Error("Question data is missing")
        setQuestion(data.question)
      } catch (err: any) {
        setError(err?.message || "Failed to load question")
      } finally {
        setLoading(false)
      }
    })()
  }, [propertyId])
```

```typescript
// Purpose: Submits selected answer to API and handles response
// components/quiz-api-modal.tsx (lines 70-100)
const submit = async () => {
  if (!selected || !question) return
  try {
    setSubmitted(true)
    const res = await fetch(`/api/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        question_ID: question.question_ID, 
        selected_answer: selected 
      }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data?.message || "Failed to submit answer")
    
    const isCorrect = data.is_correct
    setResult(isCorrect)
    onAnswered(isCorrect)
  } catch (err: any) {
    setError(err?.message || "Failed to submit answer")
  } finally {
    setSubmitted(false)
  }
}
```

**Explanation:**

The Quiz Modal component fetches Python programming questions from `/api/questions/[propertyId]` when mounted, displaying a loading state during the fetch. Once loaded, it presents a multiple-choice question with four options (A, B, C, D). When the player selects an answer and submits, the component sends the response to `/api/answers`, which validates the answer and returns correctness. The result is displayed to the player, and the `onAnswered` callback is invoked with the correctness status, allowing the parent component to proceed with rent calculation or purchase eligibility based on the quiz outcome.

#### 1.2.5 Game Page (`app/game/page.tsx`)

**Source Code:**

```typescript
// Purpose: Initializes Game Page component state and hooks
// app/game/page.tsx (lines 73-100)
export default function GamePage() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("sessionId")
  const viewParam = searchParams.get("view")
  const [session, setSession] = useState<any>(null)
  const [players, setPlayers] = useState<any[]>([])
  const [showScanner, setShowScanner] = useState(false)
  const [scannedPropertyId, setScannedPropertyId] = useState<string | null>(null)
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null)
  const [turnIndex, setTurnIndex] = useState(0)
  const [turnPhase, setTurnPhase] = useState<TimerPhase>("idle")
  const [activeResolution, setActiveResolution] = useState<PropertyResolution | null>(null)
  const [isResolvingTile, setIsResolvingTile] = useState(false)
  const [isPurchasing, setIsPurchasing] = useState(false)
  const [quizPassed, setQuizPassed] = useState(false)
  const { state: timerState, start: startTimer, reset: resetTimer } = useActionTimer()
```

```typescript
// Purpose: Sets up Supabase Realtime subscriptions for game state synchronization
// app/game/page.tsx (lines 200-250)
useEffect(() => {
  if (!sessionId) return

  const supabase = getBrowserSupabase()
  
  // Subscribe to user_game_sessions for player updates
  const userSessionSub = supabase
    .channel(`user_game_sessions:${sessionId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'user_game_sessions',
      filter: `session_ID=eq.${sessionId}`
    }, () => {
      fetchSession()
    })
    .subscribe()

  // Subscribe to player_properties for ownership changes
  const propertiesSub = supabase
    .channel(`player_properties:${sessionId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'player_properties'
    }, () => {
      fetchSession()
    })
    .subscribe()

  // Subscribe to game_sessions for turn state
  const gameSessionSub = supabase
    .channel(`game_sessions:${sessionId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'game_sessions',
      filter: `session_ID=eq.${sessionId}`
    }, () => {
      fetchSession()
    })
    .subscribe()

  return () => {
    userSessionSub.unsubscribe()
    propertiesSub.unsubscribe()
    gameSessionSub.unsubscribe()
  }
}, [sessionId])
```

```typescript
// Purpose: Handles QR code scanning and routes to appropriate tile handlers
// app/game/page.tsx (lines 400-500)
const handleScan = async (scannedText: string) => {
  // Parse QR code: tile:1, 1, or UUID
  let tileNumber: number | null = null
  if (scannedText.startsWith("tile:")) {
    tileNumber = parseInt(scannedText.split(":")[1])
  } else if (/^\d+$/.test(scannedText)) {
    tileNumber = parseInt(scannedText)
  }

  if (tileNumber === null || tileNumber < 0 || tileNumber >= TOTAL_TILES) {
    setError("Invalid tile number")
    return
  }

  const tileDefinition = getTileByNumber(tileNumber)
  
  // Handle special tiles
  if (tileDefinition?.type === "chance") {
    const res = await fetch(`/api/tiles/chance/draw`, { method: "POST", ... })
    await goToNextPlayer()
    return
  }
  
  if (tileDefinition?.type === "tax") {
    const res = await fetch(`/api/tiles/tax/process`, { method: "POST", ... })
    await goToNextPlayer()
    return
  }
  
  if (tileDefinition?.type === "corner") {
    await goToNextPlayer()
    return
  }

  // Handle property/utility/railroad
  const res = await fetch(`/api/turns/resolve-property`, {
    method: "POST",
    body: JSON.stringify({ tileNumber, sessionId, playerId: currentPlayerId }),
  })
  const resolution = await res.json()
  setActiveResolution(resolution)
  // Proceed to quiz if needed
}
```

**Explanation:**

The Game Page component orchestrates all game logic and state management. It uses Supabase Realtime subscriptions to synchronize game state across devices, listening to changes in `user_game_sessions`, `player_properties`, and `game_sessions` tables. The component manages turn phases (idle, dice, property, quiz, rent, upgrade) and handles player actions like dice rolls, QR scans, and property purchases. When a QR code is scanned, it determines the tile type and routes to appropriate handlers: chance/tax tiles are processed automatically, corner tiles advance the turn, and property tiles trigger quiz flows. The component supports both display mode (`?view=display`) for a dedicated board view and player mode for interactive gameplay.

### 1.3 Database Setup

#### 1.3.1 Database Schema Overview

**Source Code:**

```sql
-- Purpose: Creates players table for user accounts
-- supabase/schema.sql (lines 13-19)
CREATE TABLE IF NOT EXISTS public.players (
  player_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  register_time TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

```sql
-- Purpose: Creates game_sessions table with turn state management
-- supabase/schema.sql (lines 23-37)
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
```

```sql
-- Purpose: Creates user_game_sessions junction table for player state
-- supabase/schema.sql (lines 42-48)
CREATE TABLE IF NOT EXISTS public.user_game_sessions (
  player_ID UUID REFERENCES public.players(player_ID) ON DELETE CASCADE,
  session_ID UUID REFERENCES public.game_sessions(session_ID) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 1500,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_ID, session_ID)
);
```

```sql
-- Purpose: Creates properties table with tile_number for QR code mapping
-- supabase/schema.sql (lines 53-60)
CREATE TABLE IF NOT EXISTS public.properties (
  property_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_ID UUID REFERENCES public.game_sessions(session_ID) ON DELETE CASCADE,
  property_name TEXT NOT NULL,
  cost INTEGER NOT NULL,
  rent INTEGER NOT NULL,
  tile_number INTEGER -- Stable position on board (0-43), used for QR codes
);
```

**Explanation:**

The application uses **PostgreSQL** via Supabase with 7 main tables:

**1. `players` Table**
- Stores user account information
- Fields: `player_ID` (UUID), `username`, `email`, `password_hash`, `register_time`
- Unique constraints on `username` and `email`

**2. `game_sessions` Table**
- Stores game session metadata and turn state
- Fields:
  - `session_ID` (UUID, primary key)
  - `session_code` (unique 4-12 character code)
  - `status` (waiting, active, ended)
  - `host_ID` (references players)
  - `public_pool` (accumulated penalties/taxes)
  - Turn state: `current_turn_index`, `current_phase`, `phase_started_at`, `phase_duration`, `phase_state_id`, `last_roll`, `phase_payload`

**3. `user_game_sessions` Table**
- Junction table linking players to sessions
- Tracks player state: `balance` (default 1500), `position` (0-43)
- Composite primary key: (`player_ID`, `session_ID`)

**4. `properties` Table**
- Stores property information per session
- Fields: `property_ID`, `session_ID`, `property_name`, `cost`, `rent`, `tile_number`
- `tile_number` (0-43) used for QR code mapping

**5. `player_properties` Table**
- Tracks property ownership and upgrades
- Fields: `player_property_ID`, `player_ID`, `property_ID`, `houses` (0-4), `hotels` (0-1)
- Composite unique constraint on (`player_ID`, `property_ID`)

**6. `questions` Table**
- Stores Python programming quiz questions
- Fields: `question_ID`, `property_ID` (nullable), `question_text`, `option_A/B/C/D`, `correct_answer`, `difficulty`
- Questions can be property-specific or general

**7. `answers` Table**
- Records player quiz answers
- Fields: `answer_ID`, `player_ID`, `question_ID`, `selected_answer`, `is_correct`, `answer_time`
- Used for statistics and accuracy tracking

#### 1.3.2 Database Setup Instructions

1. **Access Supabase Dashboard**
   - Log in to your Supabase project
   - Navigate to **SQL Editor**

2. **Execute Schema**
   - Open `supabase/schema.sql`
   - Copy entire contents
   - Paste into SQL Editor
   - Click **Run** (or `Ctrl+Enter` / `Cmd+Enter`)

3. **Verify Tables**
   - Go to **Table Editor**
   - Confirm all 7 tables are created:
     - `players`
     - `game_sessions`
     - `user_game_sessions`
     - `properties`
     - `player_properties`
     - `questions`
     - `answers`

4. **Configure Row Level Security (RLS)**
   - RLS policies are included in `schema.sql`
   - Policies allow:
     - Players to read their own data
     - Authenticated users to create sessions
     - Session participants to read session data

5. **Seed Data (Optional)**
   - Use `/api/dev/seed` endpoint to populate test data
   - Generates sample players, session, properties, and questions

### 1.4 Server Configuration

#### 1.4.1 Environment Variables

Create `.env.local` in the project root:

```env
# .env.local (example configuration) 
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# JWT Authentication
JWT_SECRET=your_random_secret_key_min_32_chars

# Application URL
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

**Security Notes:**
- `SUPABASE_SERVICE_ROLE_KEY`: Server-side only, bypasses RLS
- `JWT_SECRET`: Use a strong random string (32+ characters)
- Never commit `.env.local` to version control

#### 1.4.2 Next.js Configuration

**File**: `next.config.mjs`

- **App Router**: Enabled by default in Next.js 16
- **TypeScript**: Strict mode enabled
- **Environment Variables**: Loaded from `.env.local`

#### 1.4.3 Build and Deployment

**Development:**
```bash
# package.json scripts
pnpm dev              # Start dev server (localhost:3000)
pnpm dev:network      # Start with network access (0.0.0.0)
```

**Production:**
```bash
# package.json scripts
pnpm build            # Build for production
pnpm start            # Start production server
```

**Deployment Options:**
- **Vercel**: Recommended, automatic Next.js optimization
- **Docker**: Containerized deployment
- **Self-hosted**: Node.js server with PM2 or similar

### 1.5 Core Functional Modules

#### 1.5.1 Authentication Module (`lib/auth.ts`, `lib/auth-utils.ts`)

**Source Code:**

```typescript
// Purpose: Server-side JWT token generation and verification
// lib/auth.ts (lines 11-26)
export function generateToken(payload: JwtPayload, expiresIn: string = "7d") {
  return jwt.sign(payload, JWT_SECRET, { expiresIn })
}

export function verifyToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as JwtPayload
}

export function getTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization")
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7)
  }
  const cookieToken = req.cookies.get("token")?.value
  return cookieToken ?? null
}
```

```typescript
// Purpose: Client-side token validation and auto-logout on account deletion
// lib/auth-utils.ts (lines 24-58)
export async function validateUserAndLogoutIfInvalid(): Promise<boolean> {
  if (typeof window === "undefined") return false
  
  try {
    const token = localStorage.getItem("token")
    if (!token) return false

    const res = await fetch("/api/auth/validate", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    })

    const data = await res.json()

    if (!res.ok || !data.valid) {
      clearAuthTokens()
      if (window.location.pathname !== "/login") {
        window.location.href = "/login?message=Your account has been deleted. Please register again."
      }
      return false
    }

    return true
  } catch (err) {
    clearAuthTokens()
    if (window.location.pathname !== "/login") {
      window.location.href = "/login?message=Authentication error. Please login again."
    }
    return false
  }
}
```

```typescript
// Purpose: Clears authentication tokens from localStorage and cookies
// lib/auth-utils.ts (lines 8-17)
export function clearAuthTokens() {
  if (typeof window === "undefined") return
  
  localStorage.removeItem("token")
  document.cookie = "token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax"
  document.cookie = "token=; Path=/; Max-Age=0; SameSite=Lax"
}
```

**Explanation:**

The Authentication Module provides server-side and client-side authentication utilities. Server-side functions in `lib/auth.ts` generate and verify JWT tokens with a 7-day expiration, and extract tokens from Authorization headers or HTTP-only cookies. Client-side utilities in `lib/auth-utils.ts` validate user existence by calling `/api/auth/validate`, automatically logging out if the account is deleted. The `clearAuthTokens` function removes tokens from both localStorage and cookies. Security features include bcrypt password hashing, JWT expiration, HTTP-only cookies to prevent XSS attacks, and automatic session invalidation when accounts are deleted.

#### 1.5.2 Board Tiles Module (`lib/board-tiles.ts`)

**Source Code:**

```typescript
// Purpose: Defines tile type and color group enums
// lib/board-tiles.ts (lines 14-28)
export type TileType = "corner" | "property" | "chance" | "tax" | "utility" | "railroad"

export type ColorGroup =
  | "brown"
  | "light-blue"
  | "pink"
  | "orange"
  | "red"
  | "yellow"
  | "green"
  | "dark-blue"
  | null
```

```typescript
// Purpose: BoardTile interface defining tile structure
// lib/board-tiles.ts (lines 33-48)
export interface BoardTile {
  tileNumber: number
  type: TileType
  name: string
  concept?: string
  colorGroup?: ColorGroup
  cost?: number
  rent?: number
}
```

```typescript
// Purpose: Lookup function to get tile by number with validation
// lib/board-tiles.ts (lines 409-415)
export function getTileByNumber(tileNumber: number): BoardTile | undefined {
  if (tileNumber < 0 || tileNumber >= TOTAL_TILES) {
    return undefined
  }
  return BOARD_TILES[tileNumber]
}
```

```typescript
// Purpose: Maps color group names to hex color values
// lib/board-tiles.ts (lines 417-427)
export function getColorGroupColor(group: ColorGroup): string {
  const colorMap: Record<NonNullable<ColorGroup>, string> = {
    brown: "#8B4513",
    "light-blue": "#87CEEB",
    pink: "#FFB6C1",
    orange: "#FFA500",
    red: "#FF6347",
    yellow: "#FFD700",
    green: "#32CD32",
    "dark-blue": "#4169E1",
  }
  return group ? colorMap[group] : "#FFFFFF"
}
```

**Explanation:**

The Board Tiles Module serves as the single source of truth for all 44 board tiles. It defines six tile types (corner, property, chance, tax, utility, railroad) and eight color groups for properties. The `BOARD_TILES` array contains complete tile definitions with tile numbers, types, names, Python concepts, color groups, costs, and rent values. Utility functions include `getTileByNumber` for validated tile lookup and `getColorGroupColor` for visual rendering. Property tiles are organized into color groups representing Python control flow concepts, enabling monopoly rules when players own all properties in a group.

#### 1.5.3 Device Role Module (`lib/device-role.ts`)

**Source Code:**

```typescript
// Purpose: Extracts player ID from JWT token in localStorage
// lib/device-role.ts (lines 15-27)
export function getCurrentPlayerId(): string | null {
  if (typeof window === "undefined") return null
  
  try {
    const token = localStorage.getItem("token")
    if (!token) return null
    
    const payload = JSON.parse(atob(token.split(".")[1]))
    return payload?.playerId ?? null
  } catch {
    return null
  }
}
```

```typescript
// Purpose: Determines device role based on authentication and URL parameters
// lib/device-role.ts (lines 40-47)
export function getDeviceRole(playerId: string | null, hostId: string | null, viewParam: string | null): DeviceRole {
  if (viewParam === "display") return "display"
  
  if (!playerId) return "unknown"
  if (isHost(playerId, hostId)) return "host"
  return "player"
}
```

```typescript
// Purpose: Checks if device should show display view (virtual board)
// lib/device-role.ts (lines 53-55)
export function shouldShowDisplayView(viewParam: string | null): boolean {
  return viewParam === "display"
}
```

```typescript
// Purpose: Determines view mode with legacy support and default to player view
// lib/device-role.ts (lines 66-81)
export function shouldShowCentralView(
  playerId: string | null,
  hostId: string | null,
  viewParam: string | null
): boolean {
  if (viewParam === "display") return true
  if (viewParam === "central") return true
  if (viewParam === "player") return false
  return false  // Default: all players see player view
}
```

**Explanation:**

The Device Role Module enables multi-device architecture by determining device roles and view modes. It defines four roles: `display` (dedicated board view via `?view=display`), `host` (session creator), `player` (regular participant), and `unknown` (unauthenticated). The `getCurrentPlayerId` function extracts player ID from JWT tokens, while `getDeviceRole` determines the role based on authentication state and URL parameters. The `shouldShowDisplayView` function checks for display mode, and `shouldShowCentralView` handles view determination with legacy support. By default, all players (including host) see the player view, allowing the host to participate as a regular player while using a separate device for the display view.

#### 1.5.4 Action Timer Module (`lib/use-action-timer.ts`)

**Source Code:**

```typescript
// Purpose: Defines timer phase types and configuration
// lib/use-action-timer.ts (lines 5-17)
export type TimerPhase = "idle" | "dice" | "property" | "quiz" | "rent" | "upgrade"

export type TimerConfig = {
  phase: TimerPhase
  duration: number
  onExpire: () => void
}
```

```typescript
// Purpose: Custom React hook for phase-based countdown timer
// lib/use-action-timer.ts (lines 31-96)
export function useActionTimer() {
  const [state, setState] = useState<TimerState>({
    phase: "idle",
    timeLeft: 0,
    isRunning: false,
  })

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const onExpireRef = useRef<() => void>(() => {})

  const start = useCallback((config: TimerConfig) => {
    clearTimer()
    onExpireRef.current = config.onExpire
    setState({
      phase: config.phase,
      timeLeft: config.duration,
      isRunning: true,
    })

    timerRef.current = setInterval(() => {
      setState((prev) => {
        if (!prev.isRunning) return prev
        const nextTime = prev.timeLeft - 1
        if (nextTime <= 0) {
          clearTimer()
          onExpireRef.current?.()
          return { phase: "idle", timeLeft: 0, isRunning: false }
        }
        return { ...prev, timeLeft: nextTime }
      })
    }, 1000)
  }, [clearTimer])

  return { state, start, stop, reset }
}
```

**Explanation:**

The Action Timer Module manages time-limited phases using a custom React hook. It supports six phases (idle, dice, property, quiz, rent, upgrade), each with configurable durations. The `useActionTimer` hook maintains timer state, decrements time every second, and triggers expiration callbacks when time reaches zero. The timer uses React refs to store the interval and expiration callback, ensuring proper cleanup on unmount. Timer durations are synchronized with server state, and the module provides `start`, `stop`, and `reset` methods for phase management.

#### 1.5.5 Chance Events Module (`lib/chance-events.ts`)

**Source Code:**

```typescript
// Purpose: Defines chance event effect types
// lib/chance-events.ts (lines 1-16)
export type ChanceEffect =
  | { type: "money"; amount: number; toPool?: boolean }
  | { type: "collect_pool" }

export interface ChanceEvent {
  id: string
  title: string
  description: string
  effect: ChanceEffect
}
```

```typescript
// Purpose: Array of chance events with Python-themed descriptions
// lib/chance-events.ts (lines 18-55)
export const CHANCE_EVENTS: ChanceEvent[] = [
  {
    id: "lint-bonus",
    title: "Linting Bonus",
    description: "Your code passed linting with zero warnings. Collect $150.",
    effect: { type: "money", amount: 150 },
  },
  {
    id: "bug-fix-bill",
    title: "Production Bug Fix",
    description: "Hotfix deployed in production. Pay $120 into the debugging pool.",
    effect: { type: "money", amount: -120, toPool: true },
  },
  // ... more events
]
```

```typescript
// Purpose: Randomly selects a chance event from the array
// lib/chance-events.ts (lines 57-59)
export function drawChanceEvent(): ChanceEvent {
  return CHANCE_EVENTS[Math.floor(Math.random() * CHANCE_EVENTS.length)]
}
```

**Explanation:**

The Chance Events Module defines random events for chance tiles. Events include positive effects (money gains), negative effects (money deductions, optionally to public pool), and special effects (collecting the public pool). Each event has an ID, title, description, and effect. The `drawChanceEvent` function randomly selects an event from the array. When a player lands on a chance tile, the `/api/tiles/chance/draw` endpoint uses this function to select an event, applies the effect to update player balances and the public pool, and automatically advances the turn.

### 1.6 API Routes or Endpoints

#### 1.6.1 Authentication Endpoints

**POST `/api/auth/register`**

**Source Code:**

```typescript
// Purpose: Registers new user with password hashing and uniqueness validation
// app/api/auth/register/route.ts (lines 12-45)
export async function POST(req: Request) {
  const body = await req.json()
  const { username, email, password } = schema.parse(body)

  const supabase = getServerSupabase()

  // Check if user exists
  const { data: existing } = await supabase
    .from("players")
    .select("player_ID")
    .or(`email.eq.${email},username.eq.${username}`)
    .limit(1)
    .maybeSingle()
  if (existing) {
    return NextResponse.json({ message: "User already exists" }, { status: 409 })
  }

  const password_hash = await bcrypt.hash(password, 10)
  const { data, error } = await supabase
    .from("players")
    .insert({ username, email, password_hash })
    .select("player_ID, username, email")
    .single()

  return NextResponse.json({ user: data })
}
```

**Explanation:**

This endpoint registers new users by validating input, checking for existing email/username, hashing the password with bcrypt (10 rounds), and creating a new player record. Returns user data without the password hash.

**POST `/api/auth/login`**

**Source Code:**

```typescript
// Purpose: Authenticates user and returns JWT token with HTTP-only cookie
// app/api/auth/login/route.ts (lines 12-47)
export async function POST(req: Request) {
  const body = await req.json()
  const { emailOrUsername, password } = schema.parse(body)

  const supabase = getServerSupabase()
  const { data: user } = await supabase
    .from("players")
    .select("player_ID, username, email, password_hash")
    .or(`email.eq.${emailOrUsername},username.eq.${emailOrUsername}`)
    .limit(1)
    .single()

  const ok = await bcrypt.compare(password, user.password_hash)
  if (!ok) {
    return NextResponse.json({ message: "Invalid credentials" }, { status: 401 })
  }

  const token = generateToken({ playerId: user.player_ID, username: user.username })

  const res = NextResponse.json({ token, user: { player_ID, username, email } })
  res.headers.set(
    "Set-Cookie",
    `token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`
  )
  return res
}
```

**Explanation:**

This endpoint authenticates users by finding the player by email or username, comparing the password hash with bcrypt, and generating a JWT token. The token is returned in the response body and set as an HTTP-only cookie with a 7-day expiration.

**POST `/api/auth/logout`**

**Source Code:**

```typescript
// Purpose: Clears HTTP-only authentication cookie
// app/api/auth/logout/route.ts (lines 4-21)
export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true })
  
  res.cookies.delete("token")
  res.cookies.set("token", "", {
    path: "/",
    httpOnly: true,
    maxAge: 0,
    sameSite: "lax",
  })
  
  return res
}
```

**Explanation:**

This endpoint clears the authentication cookie by deleting it and setting an empty cookie with `maxAge: 0` to ensure it expires immediately. Client-side code should also remove the token from localStorage.

**GET `/api/auth/validate`**

**Source Code:**

```typescript
// Purpose: Validates authenticated user still exists in database
// app/api/auth/validate/route.ts (lines 10-34)
export async function GET(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error
  const { payload } = auth

  const supabase = getServerSupabase()
  const { data: user, error } = await supabase
    .from("players")
    .select("player_ID, username, email")
    .eq("player_ID", payload.playerId)
    .single()

  if (error || !user) {
    return NextResponse.json({ valid: false, message: "User not found" }, { status: 401 })
  }

  return NextResponse.json({ 
    valid: true, 
    user: { player_ID: user.player_ID, username: user.username, email: user.email }
  })
}
```

**Explanation:**

This endpoint validates that the authenticated user still exists in the database. It extracts the player ID from the JWT token and queries the players table. Returns `valid: false` with 401 status if the user doesn't exist (e.g., account was deleted), enabling automatic logout on the client side.

#### 1.6.2 Session Management Endpoints

**POST `/api/sessions/create`**

**Source Code:**

```typescript
// Purpose: Creates game session with unique code and initializes properties
// app/api/sessions/create/route.ts (lines 26-85)
export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth.error) return auth.error

  const supabase = getServerSupabase()
  const code = generateCode()  // 6-character alphanumeric code

  const { data: session } = await supabase
    .from("game_sessions")
    .insert({ session_code: code, status: "waiting", host_ID: payload.playerId })
    .select("session_ID, session_code, status, host_ID")
    .single()

  // Add host as participant
  await supabase.from("user_game_sessions").insert({
    player_ID: payload.playerId,
    session_ID: sessionId,
    balance: 1500,
    position: 0,
  })

  // Create properties for purchasable tiles
  const purchasableTiles = BOARD_TILES.filter(
    (tile) => tile.type === "property" || tile.type === "railroad" || tile.type === "utility"
  )
  const propertiesToInsert = purchasableTiles.map((tile) => ({
    session_ID: sessionId,
    property_name: tile.name,
    cost: tile.cost ?? 0,
    rent: tile.rent ?? 0,
    tile_number: tile.tileNumber,
  }))

  await supabase.from("properties").insert(propertiesToInsert)

  return NextResponse.json({ session, code })
}
```

**Explanation:**

This endpoint creates a new game session by generating a unique 6-character session code, setting the creator as host, adding the host as the first player with default balance ($1500) and position (0), and creating property records for all purchasable tiles (properties, railroads, utilities) with their tile numbers for QR code mapping.

**POST `/api/sessions/join`**

**Source Code:**

```typescript
// Purpose: Joins session by code with validation for active games
// app/api/sessions/join/route.ts (lines 9-55)
export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  const { code } = schema.parse(body)

  const { data: session } = await supabase
    .from("game_sessions")
    .select("session_ID, status, host_ID")
    .eq("session_code", code.toUpperCase())
    .single()

  // Check if already in session
  const { data: existingMembership } = await supabase
    .from("user_game_sessions")
    .select("player_ID")
    .eq("player_ID", payload.playerId)
    .eq("session_ID", session.session_ID)
    .maybeSingle()

  const isHost = session.host_ID === payload.playerId
  const isAlreadyInSession = !!existingMembership

  // Allow joining if: waiting, is host, or already in session
  if (session.status !== "waiting" && !isHost && !isAlreadyInSession) {
    throw new Error("Game has already started. Only the host or existing players can join.")
  }

  // Upsert membership
  await supabase.from("user_game_sessions").upsert(
    { player_ID: payload.playerId, session_ID: session.session_ID },
    { onConflict: "player_ID,session_ID" }
  )

  return NextResponse.json({ session })
}
```

**Explanation:**

This endpoint allows players to join a session by code. It validates that new players can only join "waiting" sessions, while the host and existing players can rejoin active games. The endpoint uses upsert to create or update the player's session membership, allowing reconnection without errors.

**GET `/api/sessions/[sessionId]`**

**Source Code:**

```typescript
// Purpose: Fetches complete session data with players and property ownership
// app/api/sessions/[sessionId]/route.ts (lines 5-76)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params

  const { data: session } = await supabase
    .from("game_sessions")
    .select("session_ID, session_code, status, public_pool, host_ID, current_turn_index, current_phase, ...")
    .eq("session_ID", sessionId)
    .single()

  const { data: userSessions } = await supabase
    .from("user_game_sessions")
    .select("player_ID, balance, position")
    .eq("session_ID", sessionId)

  // Fetch player usernames and properties
  const players = userSessions.map((us) => ({
    player_ID: us.player_ID,
    balance: us.balance,
    position: us.position,
    username: playerMap.get(us.player_ID) || "Unknown",
    isHost: hostId ? us.player_ID === hostId : false,
    properties: propertiesByPlayer.get(us.player_ID) || [],
  }))

  // Sort: host first, then by player_ID
  const sortedPlayers = players.sort((a, b) => {
    if (a.isHost && !b.isHost) return -1
    if (!a.isHost && b.isHost) return 1
    return a.player_ID.localeCompare(b.player_ID)
  })

  return NextResponse.json({ session, players: sortedPlayers, hostId })
}
```

**Explanation:**

This endpoint fetches complete session data including turn state, public pool, and all players with their balances, positions, usernames, and property ownership. Players are sorted with the host first, then by player ID for consistent ordering. The response includes all data needed to render the game state.

**POST `/api/sessions/[sessionId]/start`**

**Source Code:**

```typescript
// Purpose: Transitions session to active status and initializes turn state
// app/api/sessions/[sessionId]/start/route.ts (lines 7-65)
export async function POST(req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const auth = requireAuth(req)
  const { sessionId } = await params

  const { data: session } = await supabase
    .from("game_sessions")
    .select("session_ID, host_ID, status")
    .eq("session_ID", sessionId)
    .single()

  if (session.host_ID !== auth.payload.playerId) {
    return NextResponse.json({ message: "Only the host can start the game" }, { status: 403 })
  }

  const phaseStateId = randomUUID()
  const { data: updatedSession } = await supabase
    .from("game_sessions")
    .update({
      status: "active",
      current_turn_index: 0,
      current_phase: "dice",
      phase_duration: 60,
      phase_started_at: new Date().toISOString(),
      phase_state_id: phaseStateId,
      last_roll: null,
      phase_payload: null,
    })
    .eq("session_ID", sessionId)
    .select("...")
    .single()

  return NextResponse.json({ success: true, status: "active", session: updatedSession })
}
```

**Explanation:**

This endpoint transitions a session from "waiting" to "active" status. Only the host can start the game. It initializes turn state with turn index 0, phase "dice", a 60-second timer, and generates a new phase_state_id for optimistic locking. The first player's turn begins immediately.

**GET `/api/sessions/[sessionId]/qr-codes`**

**Source Code:**

```typescript
// Purpose: Returns QR code data for all properties in session
// app/api/sessions/[sessionId]/qr-codes/route.ts (lines 5-51)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params

  const { data: properties } = await supabase
    .from("properties")
    .select("property_ID, property_name, cost, rent, tile_number")
    .eq("session_ID", sessionId)
    .order("tile_number")

  const qrCodes = properties.map((prop) => ({
    property_ID: prop.property_ID,
    property_name: prop.property_name,
    cost: prop.cost,
    rent: prop.rent,
    tile_number: prop.tile_number,
    qr_content: `tile:${prop.tile_number}`,  // Format: "tile:1"
  }))

  return NextResponse.json({
    sessionId,
    qrCodes,
    instructions: {
      format: "Each QR code contains: tile:NUMBER (e.g., 'tile:1')",
      note: "Tile numbers (0-43) are stable across ALL games",
    },
  })
}
```

**Explanation:**

This endpoint returns QR code data for all properties in a session. Each QR code contains the format `tile:{number}` where the number corresponds to the tile's position on the board (0-43). These tile numbers are stable across all game sessions, allowing QR codes to be printed once and reused for multiple games.

#### 1.6.3 Turn Management Endpoints

**POST `/api/turns/update-position`**

**Source Code:**

```typescript
// Purpose: Updates player position after dice roll with validation
// app/api/turns/update-position/route.ts (lines 7-35)
const bodySchema = z.object({
  sessionId: z.string().uuid(),
  position: z.number().int().min(0).max(39),  // Note: Should be max(43) for 44 tiles
})

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  const body = await req.json()
  const { sessionId, position } = bodySchema.parse(body)

  const supabase = getServerSupabase()

  const { error } = await supabase
    .from("user_game_sessions")
    .update({ position })
    .eq("player_ID", auth.payload.playerId)
    .eq("session_ID", sessionId)

  if (error) throw error

  return NextResponse.json({ success: true, position })
}
```

**Explanation:**

This endpoint updates a player's position on the board after a dice roll. The position schema validates it's between 0-39 (note: should be 0-43 for 44 tiles, this may need updating). The update is scoped to the specific player and session, ensuring players can only update their own position. Position wraps around the board when exceeding the maximum.

**POST `/api/turns/update-state`**

**Source Code:**

```typescript
// Purpose: Updates turn state with optimistic locking to prevent race conditions
// app/api/turns/update-state/route.ts (lines 19-76)
export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  const body = bodySchema.parse(await req.json())

  const updates = {
    current_turn_index: body.turnIndex,
    current_phase: body.phase,
    phase_duration: body.duration,
    phase_started_at: new Date().toISOString(),
    phase_state_id: randomUUID(),  // New state ID for optimistic locking
    last_roll: body.lastRoll ?? null,
    phase_payload: body.payload ?? null,
  }

  let query = supabase
    .from("game_sessions")
    .update(updates)
    .eq("session_ID", body.sessionId)

  // Optimistic locking: only update if state hasn't changed
  if (body.expectedStateId) {
    query = query.eq("phase_state_id", body.expectedStateId)
  }

  const { data: session, error } = await query.select("...").single()

  if (error) {
    if (body.expectedStateId) {
      return NextResponse.json({ message: "Turn state already advanced" }, { status: 409 })
    }
    throw error
  }

  return NextResponse.json({ success: true, session })
}
```

**Explanation:**

This endpoint updates the shared turn state (phase, turn index, timer, etc.) with optimistic locking. The `expectedStateId` parameter allows clients to ensure the state hasn't changed since they last read it. If the state has advanced (different `phase_state_id`), the update returns 409 Conflict, preventing race conditions from concurrent updates.

**POST `/api/turns/resolve-property`**

**Source Code:**

```typescript
// Purpose: Resolves property tile and calculates rent with house/hotel multipliers
// app/api/turns/resolve-property/route.ts (lines 87-143)
// Calculate rent based on houses/hotels
const baseRent = Number(property.rent ?? 0)
const houses = ownership.houses ?? 0
const hotels = ownership.hotels ?? 0

let rent = baseRent
if (hotels > 0) {
  rent = baseRent * 5
} else if (houses === 4) {
  rent = baseRent * 3
} else if (houses === 3) {
  rent = baseRent * 2.5
} else if (houses === 2) {
  rent = baseRent * 2
} else if (houses === 1) {
  rent = baseRent * 1.5
}

return NextResponse.json({
  status: "pay_rent",
  property: { id, name, cost, rent },
  owner: { player_ID, username, balance },
  rentCharged: rent,
  playerBalance: playerSession.balance,
})
```

**Explanation:**

This endpoint resolves property tiles when a player lands on them. It checks ownership status and returns `unowned`, `owned_by_self`, or `pay_rent`. For owned properties, it calculates rent using multipliers: 0 houses (1x), 1 house (1.5x), 2 houses (2x), 3 houses (2.5x), 4 houses (3x), or hotel (5x). The calculated rent is returned but not deducted until after the quiz result.

**POST `/api/turns/process-penalty`**

**Source Code:**

```typescript
// Purpose: Processes quiz answer and applies rent with penalty for wrong answers
// app/api/turns/process-penalty/route.ts (lines 77-165)
// Calculate rent with house/hotel multipliers
let calculatedRent = baseRent
if (hotels > 0) {
  calculatedRent = baseRent * 5
} else if (houses === 4) {
  calculatedRent = baseRent * 3
} // ... other multipliers

let finalRent = calculatedRent
let penaltyAmount = 0

if (!isCorrect || isTimeout) {
  // Wrong answer or timeout: 1.5x rent penalty
  finalRent = Math.floor(calculatedRent * 1.5)
  penaltyAmount = finalRent - calculatedRent
}

// Deduct rent from player, add base rent to owner
const newPlayerBalance = Number(playerSession.balance ?? 0) - finalRent
const updatedOwnerBalance = Number(ownerSession.balance ?? 0) + calculatedRent

// Add penalty to public pool
const newPool = currentPool + penaltyAmount
```

**Explanation:**

This endpoint processes quiz answers and calculates rent payments. If the answer is correct, the player pays the calculated rent (with house/hotel multipliers). If wrong or timed out, the player pays 1.5x the calculated rent, with the penalty amount added to the public pool. The owner receives the base calculated rent, while penalties go to the pool. The endpoint handles bankruptcy by allowing negative balances.

#### 1.6.4 Property Endpoints

**POST `/api/properties/[propertyId]/purchase`**

**Source Code:**

```typescript
// Purpose: Purchases unowned property with balance validation
// app/api/properties/[propertyId]/purchase/route.ts (lines 9-59)
export async function POST(req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  const auth = requireAuth(req)
  const { propertyId } = await params
  const { session_ID, price } = schema.parse(body)

  // Check if property is already owned
  const { data: existingOwnership } = await supabase
    .from("player_properties")
    .select("player_ID")
    .eq("property_ID", propertyId)
    .maybeSingle()
  
  if (existingOwnership) {
    return NextResponse.json({ message: "Property is already owned" }, { status: 400 })
  }

  // Check balance
  const { data: ugs } = await supabase
    .from("user_game_sessions")
    .select("balance")
    .eq("player_ID", payload.playerId)
    .eq("session_ID", session_ID)
    .single()

  if ((ugs?.balance ?? 0) < price) {
    return NextResponse.json({ message: "Insufficient funds" }, { status: 400 })
  }

  // Create ownership and deduct cost
  await supabase.from("player_properties").insert({
    player_ID: payload.playerId,
    property_ID: propertyId,
    houses: 0,
    hotels: 0,
  })
  await supabase
    .from("user_game_sessions")
    .update({ balance: (ugs!.balance as number) - price })
    .eq("player_ID", payload.playerId)
    .eq("session_ID", session_ID)

  return NextResponse.json({ ok: true })
}
```

**Explanation:**

This endpoint purchases an unowned property. It validates that the property isn't already owned, checks the player has sufficient balance, creates a `player_properties` entry with 0 houses/hotels, and deducts the property cost from the player's balance. The purchase is atomic within the database transaction.

**POST `/api/properties/[propertyId]/upgrade`**

**Source Code:**

```typescript
// Purpose: Updates property houses/hotels count with ownership validation
// app/api/properties/[propertyId]/upgrade/route.ts (lines 9-45)
export async function POST(req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  const auth = requireAuth(req)
  const { propertyId } = await params
  const { session_ID, houses, hotels } = schema.parse(body)

  // Verify ownership
  const { data: ownership } = await supabase
    .from("player_properties")
    .select("player_property_ID, houses, hotels")
    .eq("player_ID", payload.playerId)
    .eq("property_ID", propertyId)
    .single()

  if (!ownership) {
    return NextResponse.json({ message: "Not owner" }, { status: 403 })
  }

  const update: any = {}
  if (typeof houses === "number") update.houses = houses
  if (typeof hotels === "number") update.hotels = hotels

  await supabase
    .from("player_properties")
    .update(update)
    .eq("player_property_ID", ownership.player_property_ID)

  return NextResponse.json({ ok: true })
}
```

**Explanation:**

This endpoint upgrades a property by updating the houses (0-4) or hotels (0-1) count. It validates ownership before allowing the update. The endpoint accepts optional `houses` and `hotels` parameters, updating only the provided values. Note: Cost validation for upgrades should be added in future versions.

**GET `/api/properties`**

**Source Code:**

```typescript
// Purpose: Lists all properties in a session
// app/api/properties/route.ts (lines 4-37)
export async function GET(req: Request) {
  const url = new URL(req.url)
  const session_id = url.searchParams.get("session_id")

  const { data } = await supabase
    .from("properties")
    .select("property_ID, property_name, cost, rent")
    .eq("session_ID", session_id)

  return NextResponse.json({ properties: data })
}
```

**Explanation:**

This endpoint returns all properties in a session, including their IDs, names, costs, and rent values. The endpoint handles both `session_ID` and `session_id` column name variations for compatibility. Property ownership and upgrade status can be determined by querying the `player_properties` table separately.

#### 1.6.5 Special Tile Endpoints

**POST `/api/tiles/chance/draw`**

**Source Code:**

```typescript
// Purpose: Draws random chance event and applies effect to player balance/pool
// app/api/tiles/chance/draw/route.ts (lines 49-82)
const event = drawChanceEvent()
let updatedBalance = Number(playerSession.balance ?? 0)
let updatedPool = Number(session.public_pool ?? 0)

if (event.effect.type === "money") {
  updatedBalance += event.effect.amount
  if (event.effect.amount < 0 && event.effect.toPool) {
    updatedPool += Math.abs(event.effect.amount)
  }
} else if (event.effect.type === "collect_pool") {
  updatedBalance += updatedPool
  updatedPool = 0
}

await supabase
  .from("user_game_sessions")
  .update({ balance: updatedBalance })
  .eq("player_ID", auth.payload.playerId)
  .eq("session_ID", sessionId)

return NextResponse.json({
  success: true,
  event,
  playerBalance: updatedBalance,
  publicPool: updatedPool,
  message: event.description,
})
```

**Explanation:**

This endpoint draws a random chance event using `drawChanceEvent()` from the chance events module. It applies the effect: money events update the player balance (negative amounts optionally go to the public pool), and collect_pool events transfer the entire pool to the player. The updated balances and pool are saved to the database, and the event description is returned. The turn automatically advances after processing.

**POST `/api/tiles/tax/process`**

**Source Code:**

```typescript
// Purpose: Processes tax tile payment and handles bankruptcy
// app/api/tiles/tax/process/route.ts (lines 47-104)
const taxAmount = TAX_AMOUNTS[tile.name] || 100
const currentBalance = Number(playerSession.balance ?? 0)
const newBalance = currentBalance - taxAmount
const isBankrupt = newBalance < 0

if (isBankrupt) {
  // Set balance to 0 and add remaining to public pool
  const remainingDebt = Math.abs(newBalance)
  await supabase
    .from("user_game_sessions")
    .update({ balance: 0 })
    .eq("player_ID", auth.payload.playerId)
    .eq("session_ID", sessionId)

  const currentPool = Number(session?.public_pool ?? 0)
  await supabase
    .from("game_sessions")
    .update({ public_pool: currentPool + remainingDebt })
    .eq("session_ID", sessionId)
} else {
  // Update player balance and add tax to public pool
  await supabase
    .from("user_game_sessions")
    .update({ balance: newBalance })
    .eq("player_ID", auth.payload.playerId)
    .eq("session_ID", sessionId)

  await supabase
    .from("game_sessions")
    .update({ public_pool: currentPool + taxAmount })
    .eq("session_ID", sessionId)
}
```

**Explanation:**

This endpoint processes tax tile payments. It determines the tax amount based on the tile name (defaults to 100), deducts it from the player's balance, and adds it to the public pool. If the deduction results in a negative balance (bankruptcy), the balance is set to 0 and the remaining debt is added to the public pool. The endpoint returns updated balances and bankruptcy status, and the turn automatically advances after processing.

**GET `/api/tiles/all`**

**Source Code:**

```typescript
// Purpose: Returns all 44 board tiles with QR code content
// app/api/tiles/all/route.ts (lines 4-17)
export async function GET() {
  const tiles = BOARD_TILES.map((tile) => ({
    tile_number: tile.tileNumber,
    name: tile.name,
    concept: tile.concept ?? null,
    type: tile.type,
    color_group: tile.colorGroup ?? null,
    cost: tile.cost ?? null,
    rent: tile.rent ?? null,
    qr_content: `tile:${tile.tileNumber}`,
  }))

  return NextResponse.json({ tiles })
}
```

**Explanation:**

This endpoint returns all 44 board tiles from the `BOARD_TILES` array, including their tile numbers, names, types, concepts, color groups, costs, rents, and QR code content. The QR content follows the format `tile:{number}`, which is used for generating physical QR codes that work across all game sessions.

#### 1.6.6 Question Endpoints

**GET `/api/questions/[propertyId]`**

**Source Code:**

```typescript
// Purpose: Fetches property-specific or random general question
// app/api/questions/[propertyId]/route.ts (lines 36-84)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  const { propertyId } = await params
  const supabase = getServerSupabase()
  
  // First, try property-specific question
  const { data: propertyQuestion } = await supabase
    .from("questions")
    .select("*")
    .eq("property_ID", propertyId)
    .limit(1)
    .maybeSingle()
  
  if (propertyQuestion) {
    return NextResponse.json({ question: normalizeQuestion(propertyQuestion) })
  }
  
  // Otherwise, fetch random general question (property_ID is null)
  const { data: generalQuestions } = await supabase
    .from("questions")
    .select("*")
    .is("property_ID", null)
  
  if (!generalQuestions || generalQuestions.length === 0) {
    return NextResponse.json({ 
      message: "No questions available. Please seed questions first." 
    }, { status: 404 })
  }
  
  const randomQuestion = generalQuestions[Math.floor(Math.random() * generalQuestions.length)]
  return NextResponse.json({ question: normalizeQuestion(randomQuestion) })
}
```

**Explanation:**

This endpoint fetches a quiz question for a property. It first attempts to find a property-specific question (where `property_ID` matches). If none exists, it falls back to a random general question (where `property_ID` is null). The question data is normalized to handle both camelCase and snake_case column names. Returns 404 if no questions are available in the database.

#### 1.6.7 Profile Endpoints

**GET `/api/profile`**

**Source Code:**

```typescript
// Purpose: Fetches user profile with statistics and game history
// app/api/profile/route.ts (lines 6-157)
export async function GET(req: NextRequest) {
  const auth = requireAuth(req)
  const { payload } = auth

  // Fetch user info
  const { data: player } = await supabase
    .from("players")
    .select("player_ID, username, email, register_time")
    .eq("player_ID", payload.playerId)
    .single()

  // Fetch all games user participated in
  const { data: userSessions } = await supabase
    .from("user_game_sessions")
    .select("session_ID, balance, position")
    .eq("player_ID", payload.playerId)

  // Calculate statistics
  const totalGames = gameSessions.length
  const endedGames = gameSessions.filter((g) => g.status === "ended")
  
  // Find games won (highest balance in ended games)
  let gamesWon = 0
  for (const game of endedGames) {
    const { data: allPlayersInGame } = await supabase
      .from("user_game_sessions")
      .select("player_ID, balance")
      .eq("session_ID", game.session_ID)
      .order("balance", { ascending: false })
      .limit(1)
    
    if (allPlayersInGame?.[0]?.player_ID === payload.playerId) {
      gamesWon++
    }
  }

  const winRate = totalGames > 0 ? Math.round((gamesWon / totalGames) * 100) : 0

  // Calculate accuracy from quiz answers
  const { data: answers } = await supabase
    .from("answers")
    .select("player_id, is_correct")
    .eq("player_id", payload.playerId)

  const totalAnswers = answers?.length || 0
  const correctAnswers = answers?.filter((a) => a.is_correct).length || 0
  const accuracy = totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0

  // Build game history with rankings
  const gameHistory = await Promise.all(
    gameSessions.map(async (game) => {
      // Get all players sorted by balance
      const players = (gamePlayers || [])
        .map((p) => ({ player_ID: p.player_ID, username: playerMap.get(p.player_ID), balance: p.balance }))
        .sort((a, b) => (b.balance || 0) - (a.balance || 0))

      const winner = players[0]
      const userRank = players.findIndex((p) => p.player_ID === payload.playerId) + 1

      return {
        session_ID: game.session_ID,
        session_code: game.session_code,
        date: new Date(game.create_time).toLocaleDateString(),
        players: players.map((p) => p.username),
        winner: winner?.username,
        your_rank: userRank,
        your_balance: userPlayer?.balance || 0,
      }
    })
  )

  return NextResponse.json({
    player: { player_ID, username, email, register_time },
    statistics: { totalGames, gamesWon, winRate, accuracy, totalAnswers, correctAnswers },
    gameHistory: gameHistory.slice(0, 20),
  })
}
```

**Explanation:**

This endpoint fetches the user's profile including account information, game statistics (total games, games won, win rate, quiz accuracy), and game history. Statistics are calculated by querying user sessions and answers. Game history includes session details, player rankings, winners, and the user's performance. The history is limited to the last 20 games for performance.

**PUT `/api/profile/update`**

**Source Code:**

```typescript
// Purpose: Updates username or email with uniqueness validation
// Note: This endpoint may need to be created if not present
// Expected implementation:
export async function PUT(req: NextRequest) {
  const auth = requireAuth(req)
  const { username, email } = await req.json()

  // Validate uniqueness
  const { data: existing } = await supabase
    .from("players")
    .select("player_ID")
    .or(`email.eq.${email},username.eq.${username}`)
    .neq("player_ID", auth.payload.playerId)
    .maybeSingle()

  if (existing) {
    return NextResponse.json({ message: "Username or email already taken" }, { status: 409 })
  }

  await supabase
    .from("players")
    .update({ username, email })
    .eq("player_ID", auth.payload.playerId)

  return NextResponse.json({ success: true })
}
```

**Explanation:**

This endpoint updates the user's username or email. It validates that the new username/email is unique (not used by other players), then updates the `players` table. The endpoint ensures users cannot change to credentials that are already in use by other accounts.

### 1.7 Configuration Files

#### 1.7.1 `package.json`

**Source Code:**

```json
// Purpose: Defines project dependencies, scripts, and metadata
// package.json (lines 1-83)
{
  "name": "The-Python-City",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "build": "next build",
    "dev": "next dev",
    "dev:network": "next dev -H 0.0.0.0",
    "lint": "eslint .",
    "start": "next start",
    "generate-qr": "node scripts/generate-qr-images.js"
  },
  "dependencies": {
    "next": "16.0.1",
    "react": "19.2.0",
    "@supabase/supabase-js": "^2.79.0",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "qrcode": "^1.5.4",
    "@yudiel/react-qr-scanner": "^2.2.0",
    "zod": "3.25.76",
    // ... additional UI and utility dependencies
  },
  "devDependencies": {
    "typescript": "^5.9.3",
    "@types/node": "^22",
    "@types/react": "^19",
    "@types/bcryptjs": "^2.4.6",
    "@types/jsonwebtoken": "^9.0.6",
    "tailwindcss": "^4.1.9"
  }
}
```

**Explanation:**

The `package.json` file defines the project's dependencies, scripts, and metadata. Key dependencies include Next.js 16.0.1 for the React framework, React 19.2.0 for UI components, Supabase client for database operations, JWT and bcryptjs for authentication, QR code libraries for physical board integration, and Zod for schema validation. Scripts include development server (`dev`, `dev:network` for network access), production build (`build`, `start`), and QR code generation (`generate-qr`). DevDependencies include TypeScript and type definitions for type safety during development.

#### 1.7.2 `tsconfig.json`

**Source Code:**

```json
// Purpose: TypeScript compiler configuration with strict mode and path aliases
// tsconfig.json (lines 1-43)
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "target": "ES6",
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts"
  ],
  "exclude": ["node_modules"]
}
```

**Explanation:**

The `tsconfig.json` file configures TypeScript compilation with strict mode enabled for type safety. It sets the target to ES6, enables React JSX support (`jsx: "react-jsx"`), and uses Next.js bundler module resolution. The `paths` configuration creates an alias `@/*` that maps to the project root, allowing imports like `@/lib/auth` instead of relative paths. The configuration includes all TypeScript and TSX files while excluding `node_modules`, and enables incremental compilation for faster builds.

#### 1.7.3 `next.config.mjs`

**Source Code:**

```javascript
// Purpose: Next.js configuration with TypeScript build settings and image optimization
// next.config.mjs (lines 1-24)
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname_mjs = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname_mjs)
const projectRootPosix = projectRoot.replace(/\\/g, '/')

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,  // Allows build to proceed despite TypeScript errors
  },
  images: {
    unoptimized: true,  // Disables Next.js image optimization
  },
  turbopack: {
    root: projectRootPosix,  // Sets Turbopack root for multi-lockfile projects
  },
}

export default nextConfig
```

**Explanation:**

The `next.config.mjs` file configures Next.js build and runtime settings. It sets `ignoreBuildErrors: true` to allow production builds even with TypeScript errors (useful during development). Image optimization is disabled (`unoptimized: true`) to simplify deployment and avoid image optimization service requirements. The Turbopack configuration sets the project root using POSIX-style paths to avoid Windows path issues. The App Router is enabled by default in Next.js 16, and environment variables are automatically loaded from `.env.local`.

#### 1.7.4 `middleware.ts`

**Source Code:**

```typescript
// Purpose: Request middleware for route protection and authentication redirects
// middleware.ts (lines 1-34)
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const PROTECTED_PREFIXES = ["/", "/lobby", "/game", "/profile", "/scoreboard", "/results"]

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  const isProtected = PROTECTED_PREFIXES.some((p) => 
    pathname === p || pathname.startsWith(p + "/")
  )
  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/register")

  const token = req.cookies.get("token")?.value

  // Redirect to login if accessing protected route without token
  if (isProtected && !isAuthRoute && !token) {
    const url = req.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }

  // Redirect to dashboard if accessing auth routes with token
  if (isAuthRoute && token) {
    const url = req.nextUrl.clone()
    url.pathname = "/"
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/:path*"],  // Matches all routes
}
```

**Explanation:**

The `middleware.ts` file implements Next.js middleware for route protection and authentication. It defines protected routes (dashboard, lobby, game, profile, etc.) and checks for an authentication token in cookies. If a user accesses a protected route without a token, they're redirected to `/login`. If an authenticated user tries to access login/register pages, they're redirected to the dashboard. The middleware runs on all routes (`matcher: ["/:path*"]`) and executes before the request reaches the page, providing efficient route protection without requiring authentication checks in every component.

#### 1.7.5 `supabase/schema.sql`

**Source Code:**

```sql
-- Purpose: Complete database schema with tables, constraints, indexes, and RLS policies
-- supabase/schema.sql (example: players table, lines 13-19)
CREATE TABLE IF NOT EXISTS public.players (
  player_ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  register_time TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Purpose: Game sessions table with turn state management
-- supabase/schema.sql (example: game_sessions table, lines 23-37)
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

-- Purpose: Row Level Security policy example
-- supabase/schema.sql (example RLS policy)
CREATE POLICY "Players can read own data"
  ON public.players
  FOR SELECT
  USING (auth.uid() = player_ID);

-- Purpose: Index for performance optimization
-- supabase/schema.sql (example index)
CREATE INDEX IF NOT EXISTS idx_user_game_sessions_session 
  ON public.user_game_sessions(session_ID);
```

**Explanation:**

The `supabase/schema.sql` file contains the complete PostgreSQL database schema for the application. It defines seven main tables: `players` (user accounts), `game_sessions` (game state and turn management), `user_game_sessions` (player state within sessions), `properties` (property definitions), `player_properties` (ownership and upgrades), `questions` (quiz questions), and `answers` (quiz responses). The schema includes primary keys, foreign keys with cascade deletes, unique constraints, default values, and JSONB columns for flexible data storage. Row Level Security (RLS) policies restrict data access based on authentication, and indexes are created on frequently queried columns (like `session_ID`) for performance optimization. The schema is designed to be executed once in the Supabase SQL Editor to set up the entire database structure.

---

## 2.0 User Guidance

### 2.1 Getting Started

#### 2.1.1 Account Registration

To create an account, open the application in your web browser and click the **REGISTER** link on the login page. Fill out the registration form with a unique username (minimum 3 characters), a valid email address, and a password (minimum 6 characters). Click **REGISTER** to submit. After successful registration, you will be automatically logged in and redirected to the dashboard where you can see your username, statistics, and game options.

#### 2.1.2 Login

To access your account, navigate to the `/login` page or click the **LOGIN** link in the navigation. Enter your registered email or username along with your password, then click **LOGIN**. Upon successful authentication, you will be redirected to the main dashboard which displays your username, game statistics, and options to create or join game sessions.

### 2.2 Game Setup

#### 2.2.1 Creating a Game Session

To create a new game session, click the **CREATE GAME** button on the dashboard. The system will automatically generate a unique session code (e.g., "ABCD1234") and set you as the host. You will be redirected to the lobby screen where the session code is displayed prominently along with a QR code for easy sharing. Share the session code with other players either by telling them the code (which they can enter on their dashboard) or by having them scan the QR code displayed in the lobby.

#### 2.2.2 Joining a Game Session

To join an existing game session, enter the session code in the **JOIN A GAME** section on your dashboard and click **JOIN**. Once successfully added to the session, you will be taken to the lobby where you can see all players who have joined. Wait in the lobby until the host starts the game. Note that new players can only join sessions that are in "waiting" status; if a game has already started, only the host and existing players can rejoin.

#### 2.2.3 Starting the Game

The host will see a **START GAME** button in the lobby once at least two players have joined. When ready, the host clicks this button to transition the game from "waiting" to "active" status. All players are then automatically redirected to the game page. The turn order is determined with the host going first, followed by other players in the order they joined. The first player's turn begins immediately with the dice rolling phase.

### 2.3 Playing the Game

#### 2.3.1 Your Turn - Step by Step

When it is your turn, start by rolling physical dice (or using a random number generator) and enter the result (between 2 and 12) in the dice input field on your screen. Click **ROLL** or press Enter to submit. Your token position will automatically update on the virtual board. Next, move your physical token on the physical board, counting spaces equal to your dice roll and landing on the corresponding tile. The QR scanner will automatically open on your device. Point your camera at the QR code on the tile you landed on and wait for successful scan confirmation. The system will validate your position.

The action that follows depends on the tile type. For Property, Railroad, or Utility tiles, a quiz modal appears automatically with a Python programming question. Read the question, select your answer (A, B, C, or D), and click **SUBMIT** or wait for the 30-second timer to expire. If you answer correctly and the property is unowned, you will see an option to **PURCHASE** or **SKIP**. If the property is owned, you pay rent automatically. If you answer incorrectly or time out, you cannot purchase unowned properties, and for owned properties you pay 1.5x the rent (with the penalty going to the public pool). After resolving the quiz, your turn advances to the next player.

For Chance tiles, a random event is automatically drawn and applied. Money may be added or subtracted from your balance, your position may change, and the event description is shown. Your turn advances automatically without requiring a quiz. For Tax tiles, the tax amount is automatically deducted from your balance and added to the public pool, and your turn advances automatically. For Corner tiles (Start, Jail, Free Parking, Go to Jail), no action is required and your turn advances automatically.

#### 2.3.2 Property Purchase

After answering a quiz question correctly on an unowned property, a **PURCHASE** button appears showing the property cost. You can click **PURCHASE** to buy the property if you have sufficient funds, or click **SKIP** to pass on the purchase. If you choose to purchase, the cost is deducted from your balance and the property appears in your property list. Once you own a property, you will collect rent when other players land on it, with the rent amount increasing if you build houses or hotels on the property.

#### 2.3.3 Paying Rent

When you land on a property owned by another player, the rent is automatically calculated based on the base rent multiplied by a factor determined by houses or hotels on the property. The multipliers are: 0 houses (1x base rent), 1 house (1.5x), 2 houses (2x), 3 houses (2.5x), 4 houses (3x), or hotel (5x). You must answer a quiz question before paying rent. If you answer correctly, you pay the base calculated rent. If you answer incorrectly or time out, you pay 1.5x the calculated rent as a penalty. The rent is deducted from your balance and added to the property owner's balance, while any penalty amount goes to the public pool.

#### 2.3.4 Building Houses and Hotels

To build houses or hotels on your properties, you must first own all properties in a color group (creating a monopoly) and have sufficient funds to pay for the upgrades. Navigate to the property upgrade interface, select the property you want to upgrade, and choose the number of houses (0-4) or hotels (0-1) to build. After paying the upgrade cost, the houses or hotels will increase the rent multiplier for that property, making it more profitable when other players land on it.

#### 2.3.5 Special Tiles

Chance tiles automatically trigger when scanned, selecting a random event and applying its effects immediately. Examples include gaining money (e.g., "Gain $200" adds to your balance), moving to a different tile (e.g., "Go to Start" moves you to tile 0), or paying money (e.g., "Pay $100" deducts from your balance). Tax tiles automatically deduct a tax amount from your balance when scanned, with the money going to the public pool. No quiz is required for tax tiles. Corner tiles include Start (Tile 0), which is the starting position where you collect $200 when passing; Jail (Tile 10), where you are just visiting with no action required; Free Parking (Tile 22), where you may collect the public pool if implemented; and Go to Jail (Tile 30), which moves your token to the Jail tile.

### 2.4 User Interface Components

#### 2.4.1 Dashboard (`/`)

The dashboard features a pixel-art styled interface with three main sections. The top section displays "WELCOME BACK!" with the player's username. The middle section contains two cards side-by-side: "HOST A GAME" with a CREATE GAME button, and "JOIN A GAME" with a text input field and JOIN button. The bottom section shows player statistics in a three-column grid displaying total games played, win rate, and quiz accuracy percentage.

#### 2.4.2 Lobby (`/lobby`)

The lobby screen features a prominent room code display at the top with a COPY button for easy sharing. Below, a QR code is shown on the left (visible to the host only), and player cards are displayed on the right in a grid layout. Each player card shows their username, current balance (starting at $1500), position on the board (initially tile 0), and number of properties owned. The host sees a "START GAME" button at the bottom that appears when at least two players have joined the session.

#### 2.4.3 Game Page - Player View (`/game`)

The player view shows a compact interface optimized for mobile devices. The top displays the room code and public pool amount. The main card shows the player's current balance, position on the board, and a grid of owned properties represented as colored squares with house/hotel indicators (dots). Below is a dice input field (accepting values 2-12) with a ROLL button. When it is the player's turn, a QR scanner appears with a camera view for scanning tile QR codes. An action timer shows the countdown for the current phase, and a scrollable game events log displays recent game actions.

#### 2.4.4 Game Page - Display View (`/game?view=display`)

The display view shows a large virtual game board in the center, rendered as a pixel-art grid showing all 44 tiles with their names, Python concepts, and costs. Player tokens (color-coded circles) are positioned on their current tiles. The board is surrounded by game information including the room code, public pool amount, current player indicator, and alternate action buttons (Complete Current Phase and Refresh Game State). This interface is designed for a tablet or large screen device dedicated to displaying the game state.

#### 2.4.5 Quiz Modal

The quiz modal appears as an overlay when a player lands on a property, railroad, or utility tile. It displays a Python programming question at the top, followed by four labeled buttons (A, B, C, D) with answer options. A timer in the top-right corner counts down from 30 seconds. A SUBMIT button is located at the bottom to submit the selected answer. The close button is disabled during the quiz to prevent accidental dismissal. The modal features a pixel-art border matching the game's overall aesthetic.

#### 2.4.6 Profile Page (`/profile`)

The profile page displays user information in a card at the top showing username, email, and registration date, along with an EDIT button to modify profile details. Below is a statistics section showing four metrics in a grid: total games played, games won, win rate percentage, and quiz accuracy percentage. The game history section lists past games in a scrollable list, with each entry showing the session code, date, list of players, winner, and the player's rank and final balance. A LOGOUT button is located at the bottom to sign out of the account.

### 2.5 Game Flow Diagram

```
START
  ↓
Register/Login
  ↓
Dashboard
  ↓
Create/Join Session
  ↓
Lobby (Wait for Players)
  ↓
Host Starts Game
  ↓
┌─────────────────┐
│  Player's Turn  │
└─────────────────┘
  ↓
Roll Dice (2-12)
  ↓
Move Physical Token
  ↓
Scan QR Code
  ↓
┌─────────────────┐
│  Resolve Tile   │
└─────────────────┘
  ↓
┌─────────┬─────────┬─────────┬─────────┐
│Property │ Chance  │  Tax    │ Corner  │
└─────────┴─────────┴─────────┴─────────┘
  ↓         ↓         ↓         ↓
Quiz    Auto Event  Auto Tax  Auto Pass
  ↓         ↓         ↓         ↓
Correct?  ───────────┴──────────┘
  ↓
Yes: Purchase? → Pay Rent
  ↓
Next Player
  ↓
┌─────────────────┐
│  Game Continues │
│  Until:         │
│  - Bankruptcy   │
│  - Time Limit   │
│  - Manual End   │
└─────────────────┘
  ↓
Results Screen
  ↓
END
```

### 2.6 Tips for Players

Answer quizzes correctly to enable property purchases and reduce rent penalties, as wrong answers result in paying 1.5x the calculated rent. Manage your money carefully since you start with $1500; budget for both property purchases and rent payments to avoid bankruptcy. Build monopolies by owning all properties in a color group, which allows you to upgrade with houses and hotels that significantly increase rent. Watch the timer for each phase and act quickly to avoid timeouts, which result in penalties. Use a display device such as a tablet or laptop showing the virtual board for better visibility of all players' positions and the overall game state. When scanning QR codes, ensure they are clearly visible and well-lit, and hold your camera steady for accurate scanning. Track your opponents by monitoring their balances and properties in the display view to make informed strategic decisions.

---

## Appendix

### A. QR Code Generation

To generate QR codes for the physical board:

```bash
# package.json script (line 11)
# Executes: scripts/generate-qr-images.js
pnpm generate-qr
```

This creates QR code images in `qr-codes/` directory:
- Format: `tile-{number}-{name}.png`
- Content: `tile:{number}` (e.g., `tile:5`)
- All 44 tiles are generated
- Script location: `scripts/generate-qr-images.js` (lines 1-288)

### B. Troubleshooting

**QR Code Not Scanning:**
- Ensure good lighting
- Hold camera steady
- Check QR code is not damaged
- Try manual entry of tile number

**Game Not Updating:**
- Check internet connection
- Refresh the page
- Verify you're logged in
- Check if session is still active

**Can't Join Session:**
- Verify session code is correct
- Check if game has already started (only host/existing players can join active games)
- Ensure you're logged in

**Quiz Not Appearing:**
- Verify you scanned the correct tile
- Check if it's your turn
- Ensure you're in "property" phase
- Refresh if stuck

---

**Document Version**: 1.0  
**Last Updated**: 2024  
**Project**: The Python City  
**Technology Stack**: Next.js 16, React 19, TypeScript, Supabase, PostgreSQL

