# 🐍 The Python City

A hybrid physical + virtual Monopoly-style board game that teaches Python programming concepts through interactive gameplay. Players roll physical dice, move tokens on a physical board, and scan QR codes while the app handles game state, quizzes, and multiplayer synchronization.

![Python City Logo](./public/logo.png)

## 🎮 Game Overview

**The Python City** combines the classic Monopoly experience with Python programming education. Players navigate a board themed around Python control flow concepts (if/else, loops, functions, exceptions, etc.), answering quiz questions to purchase properties and advance their knowledge.

### Key Features

- 🎲 **Physical Gameplay**: Roll real dice, move physical tokens, scan QR codes
- 📚 **Educational Quizzes**: Python programming questions when landing on properties
- 🏠 **Property Management**: Buy, own, and collect rent on Python-themed properties
- 🎯 **Special Tiles**: Chance cards, tax tiles, utilities, and railroads
- 👥 **Multiplayer Support**: Real-time synchronization across multiple devices
- 📱 **Hybrid Design**: Physical board + virtual state management
- ⏱️ **Turn Timers**: Action timers to keep the game moving
- 💰 **Bankruptcy Handling**: Automatic bankruptcy detection and game end conditions

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ (for built-in `fetch` support)
- pnpm (or npm/yarn)
- A Supabase account and project
- Physical game board with QR codes (see [QR Code Generation](#qr-code-generation))

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/zh0403/ThePythonCity.git
   cd ThePythonCity
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   JWT_SECRET=your_jwt_secret
   NEXT_PUBLIC_BASE_URL=http://localhost:3000
   ```

4. **Set up the database**
   
   - Log in to your Supabase dashboard
   - Navigate to **SQL Editor** in the left sidebar
   - Click **New Query**
   - Open `supabase/schema.sql` from this repository
   - Copy the entire contents and paste into the SQL Editor
   - Click **Run** or press `Ctrl+Enter` (Windows) / `Cmd+Enter` (Mac)
   - Verify all 7 tables are created in the **Table Editor**:
     - `players`, `game_sessions`, `user_game_sessions`, `properties`, `player_properties`, `questions`, `answers`

5. **Seed the database (optional)**
   
   Seed properties and questions for a game session:
   ```bash
   # Start the dev server first
   pnpm dev
   
   # In another terminal, call the seed endpoint
   curl -X POST http://localhost:3000/api/dev/seed?sessionId=YOUR_SESSION_ID
   ```

6. **Start the development server**
   ```bash
   pnpm dev
   ```

7. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📖 Game Rules

### Basic Gameplay

1. **Roll Dice**: Players roll physical dice and enter the result (2-12)
2. **Move Token**: Move your physical token on the board
3. **Scan QR Code**: Scan the tile's QR code to verify your position
4. **Resolve Tile**: 
   - **Property/Utility/Railroad**: Answer a Python quiz to purchase or pay rent
   - **Chance**: Automatically draw a random event
   - **Tax**: Automatically pay tax
   - **Corner**: Special spaces (Start, Free Parking, Jail, Go to Jail)

### Property Purchase Flow

1. Land on an unowned property
2. Scan the QR code
3. Answer a Python programming question
4. If correct: Choose to purchase or skip
5. If incorrect: Purchase is skipped, penalty may apply

### Special Tiles

- **Chance Tiles**: Automatically draw a random event (gain/lose money, move spaces)
- **Tax Tiles**: Automatically deduct money and add to public pool
- **Utility/Railroad**: Function like properties (require quiz for purchase/rent)
- **Corner Tiles**: Start, Free Parking, Jail, Go to Jail

### Winning Conditions

- Last player remaining (others bankrupt)
- Highest net worth when game ends

## 🛠️ Development

### Project Structure

```
ThePythonCity/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── game/              # Game page
│   ├── lobby/             # Lobby page
│   └── ...
├── components/            # React components
│   ├── game-board.tsx     # Virtual board display
│   ├── player-view.tsx    # Player interface
│   ├── qr-scanner.tsx     # QR code scanner
│   └── ...
├── lib/                   # Utility libraries
│   ├── board-tiles.ts     # Board tile definitions
│   ├── supabase.ts        # Supabase client
│   └── ...
├── supabase/              # Database files
│   └── schema.sql         # Complete database schema
└── scripts/               # Utility scripts
    └── generate-qr-images.js  # QR code generator
```

### Available Scripts

- `pnpm dev` - Start development server
- `pnpm dev:network` - Start dev server accessible on local network
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm generate-qr` - Generate QR codes for all tiles

### Technology Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT tokens
- **Styling**: Tailwind CSS
- **QR Codes**: `qrcode` library
- **Real-time**: Supabase Realtime subscriptions

## 📱 QR Code Generation

Generate QR codes for all 44 board tiles:

```bash
pnpm generate-qr
```

This creates:
- PNG images for each tile (`tile-{number}-{name}.png`)
- HTML summary page (`index.html`)
- CSV reference file (`qr-codes.csv`)

**Note**: QR codes are reusable across all game sessions. Print once, use forever!

See [scripts/README.md](./scripts/README.md) for detailed instructions.

## 🧪 Testing on Mobile Devices

### Method 1: Using Local Network (Recommended)

1. **Start dev server with network access:**
   ```bash
   pnpm dev:network
   ```

2. **Find your computer's IP address:**
   - **Windows:** `ipconfig` (look for "IPv4 Address")
   - **Mac/Linux:** `ifconfig` or `ip addr show` (look for `inet` address)

3. **Connect phone to same WiFi network**

4. **Access from phone:**
   ```
   http://YOUR_IP_ADDRESS:3000
   ```
   Example: `http://192.168.1.100:3000`

5. **Test features:**
   - QR Code Scanner (camera access)
   - Player View on phone browser
   - Central View on computer/tablet
   - Multi-device synchronization

### Troubleshooting

**Can't access from phone?**
- Check firewall settings (allow Node.js through firewall)
- Verify both devices are on the same WiFi network
- Use correct IP address (192.168.x.x or 10.x.x.x, NOT 127.0.0.1)

**Camera not working?**
- Some browsers require HTTPS for camera access
- Use ngrok for HTTPS: `ngrok http 3000`
- Allow camera permissions when prompted

## 📚 Additional Documentation

- [QR Code Generation](./scripts/README.md) - QR code generation guide

## 🎯 Game Board

The board consists of **44 tiles** arranged in a 15x9 grid:

- **4 Corner Tiles**: Start, Free Parking, Jail, Go to Jail
- **32 Property Tiles**: Python concepts themed by color groups
- **8 Special Tiles**: Chance, Tax, Utility, Railroad

Tile numbers range from 0-43, wrapping around the board.

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- Row Level Security (RLS) policies in Supabase
- Input validation with Zod schemas
- Protected API routes
- **Auto-logout**: If a user is deleted from the database, they are automatically logged out on next page load

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is private and proprietary.

## 🙏 Acknowledgments

- Inspired by classic Monopoly gameplay
- Python programming concepts from Python documentation
- Built with Next.js and Supabase

---

**Made with 🐍 and ❤️ for Python learners**
