# Mendicot (Coat) — 4-Player Partnership Card Game

A festive, responsive MERN application for **Mendicot**, the classic 4-player partnership trick-taking card game.

- **Solo mode:** Play South (Team A) with a North Bot partner vs East & West Bots.
- **Pass-and-Play mode:** 4 players on one device with a privacy screen (`Pass to [name]`) between turns. Not saved to stats.
- **Guest play:** Both modes work without signing in (nothing is saved for guests).

## Project Structure

```
Web_Tech_Project/
  client/                 # React (Vite) + Tailwind CSS + Vitest
    src/
      game/               # Pure game engine, bot AI, useReducer state machine, unit tests
      components/         # Memoized Card & Hand, TrickTable, ScoreBoard, PassScreen, Celebration, Navbar, GameBoard
      pages/              # Home, Play, HowToPlay, Leaderboard, Profile, Login, Register, Terms
      context/            # AuthContext
      services/           # API fetch wrapper
  server/                 # Node.js + Express + MongoDB + Mongoose + JWT + bcryptjs
    src/
      game/               # Shared pure engine used for server-side replay verification
      models/             # User, Match
      middleware/         # JWT auth, rate limiters, error handler
      routes/             # /api/auth, /api/matches, /api/leaderboard, /api/health
      tests/              # Server replay verification tests
```

## Setup Steps

### 1. Prerequisites
- Node.js 20+ (tested on Node v22.20.0)
- MongoDB running locally or a MongoDB Atlas connection string

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
```
Edit `server/.env` and set a strong `JWT_SECRET` and your `MONGODB_URI`.

Run the server:
```bash
npm run dev
```
Server runs at `http://localhost:5000`.

### 3. Frontend Setup (`client/`)
```bash
cd client
npm install
cp .env.example .env   # Optional; dev mode proxies /api to http://localhost:5000
npm run dev
```
Open `http://localhost:5173`.

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/register` | No | Register (rate-limited, requires Terms checkbox + version) |
| POST | `/api/auth/login` | No | Login (rate-limited) |
| GET | `/api/auth/me` | Bearer JWT | Get current user & stats |
| DELETE | `/api/auth/me` | Bearer JWT | Delete account and all match data |
| POST | `/api/matches` | Bearer JWT | Replay & verify a completed Solo match and update stats |
| GET | `/api/matches` | Bearer JWT | Get authenticated user's recent match history |
| GET | `/api/leaderboard` | No | Casual leaderboard (sorted by wins, Mendicots, Tens) |

## Security & Fair Play Note

- The server **never trusts the client's result**: `POST /api/matches` receives the deal, starting leader, and 52-move list, replays every move with the pure engine, checks legality, blocks duplicate saves (`clientMatchId` unique per user), and computes the winner and stats authoritatively.
- Because the **initial deal originates on the client**, a determined user could theoretically craft a favorable deal. Therefore, the leaderboard is intended for **casual play only**.

## Running Tests & Build

```bash
# Client game engine & bot unit tests
cd client && npm test

# Client production build
cd client && npm run build

# Server replay verification tests
cd server && npm test
```
