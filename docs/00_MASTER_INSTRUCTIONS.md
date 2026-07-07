# 00 — Master Instructions (Complete, Step by Step)

Everything to build **Neon Arcade** from zero, in order. Built for **Google Antigravity IDE + Claude Code extension**. If you follow this top to bottom, you never have to guess what to do outside of Claude Code.

**The 3 docs:**
- `00_MASTER_INSTRUCTIONS.md` — this file (every step + phase prompts)
- `01_BUILD_SPEC.md` — shell details: architecture, Firebase schema, design, deploy
- `02_GAME_CONTRACT.md` — the interface every game implements

Put all three in a `/docs` folder inside the repo so Claude Code can read them.

---

## Project Snapshot

**What:** Browser party-game dashboard. Join a room by code — no account. Pick nickname + color/avatar. Host launches games the whole room plays together. Games added one at a time.
**Look:** Black background, neon orange accent. Arcade/cyberpunk, high contrast.
**Hosting:** GitHub Pages (static, free). No server.
**Networking:** Firebase Realtime Database (free tier), client-only. Rooms keyed by short code. Security via RTDB rules.
**Stack:** React + Vite + TypeScript. Plain CSS with neon tokens.
**Model:** *Shell* (rooms, players, presence, navigation) + *game plugins* that register into a stable registry. Host controls game selection. Games are turn-based or real-time, 2 to 10+ players.

> **Golden rule:** Build the shell fully (Phases 0–2) before any real game. Never edit the shell to make one game work — extend the contract in `02_GAME_CONTRACT.md` instead.

---

# PART A — One-Time Machine Setup (do once, before anything)

You only do Part A the first time. If your machine already has these, skip the ones you have.

## A1. Install Node.js (required for React/Vite)
1. Go to **https://nodejs.org**.
2. Download the **LTS** version (accept the default options in the installer).
3. Open a terminal (in Antigravity: `View → Terminal`, or `` Ctrl+` ``) and verify:
   ```
   node --version
   npm --version
   ```
   Both should print a version number. Node should be v18 or higher (v20+ ideal). If "command not found," restart the terminal or your computer so the PATH updates.

## A2. Install Git (required for GitHub)
1. Go to **https://git-scm.com/downloads**, install for your OS (accept defaults).
2. Verify: `git --version` — should print a version.
3. Set your identity (once):
   ```
   git config --global user.name "Your Name"
   git config --global user.email "you@email.com"
   ```

## A3. Create a GitHub account (if you don't have one)
1. Sign up at **https://github.com**.
2. Remember your username — it becomes part of your live URL: `https://<username>.github.io/neon-arcade/`.

## A4. Google Antigravity IDE + Claude Code extension
1. Open Antigravity.
2. Install the **Claude Code** extension (Extensions panel → search "Claude Code" → Install).
3. Sign in to Claude Code when prompted.
4. Open the Claude Code chat panel — this is where you paste the phase prompts.

You're done with machine setup. You won't repeat Part A.

---

# PART B — Create the Firebase Project (one-time, before Phase 1)

You can do Phase 0 without Firebase, but Phase 1 needs it. Do this whole section once and save the values it produces.

## B1. Create the project
1. Go to **https://console.firebase.google.com**.
2. Click **"Create a project"** (or "Add project").
3. Name it something like `neon-arcade`. Click **Continue**.
4. **Google Analytics:** toggle it **OFF** (you don't need it). Click **Create project**.
5. Wait for it to finish, click **Continue**. You're now in the project dashboard.

## B2. Register a Web App
1. On the project overview page, click the **web icon** `</>` ("Add app" → Web).
2. App nickname: `neon-arcade-web`. **Do NOT** check "Firebase Hosting" (we use GitHub Pages). Click **Register app**.
3. Firebase shows a **config object** like this:
   ```js
   const firebaseConfig = {
     apiKey: "AIza........",
     authDomain: "neon-arcade-xxxx.firebaseapp.com",
     databaseURL: "https://neon-arcade-xxxx-default-rtdb.firebaseio.com",
     projectId: "neon-arcade-xxxx",
     appId: "1:1234567890:web:abcdef123456"
   };
   ```
   **Copy all these values somewhere safe** — you'll paste them into `.env` in Phase 1. (If `databaseURL` isn't shown yet, it appears after B3.)
4. Click **Continue to console**.

> These values are safe to use in client code — they're identifiers, not passwords. Security comes from the rules in B4.

## B3. Enable Realtime Database
1. Left sidebar → **Build → Realtime Database**.
2. Click **Create Database**.
3. Pick a location close to you (e.g. `us-central1`). Click **Next**.
4. Choose **"Start in locked mode"** (we'll paste open-but-safe rules next). Click **Enable**.
5. You'll see an empty database and its URL at the top (`https://...rtdb.firebaseio.com`) — that's your `databaseURL` if you didn't get it in B2.

## B4. Paste the security rules
1. In Realtime Database, click the **Rules** tab.
2. Delete what's there and paste the rules block from `01_BUILD_SPEC.md` (the "Security rules" section).
3. Click **Publish**. It should save with no errors.

## B5. Enable Anonymous Authentication
1. Left sidebar → **Build → Authentication**.
2. Click **Get started**.
3. Go to the **Sign-in method** tab.
4. Find **Anonymous** in the list, click it, toggle **Enable**, click **Save**.

> This gives each player a temporary session ID with no login screen. Players still just type a nickname — this runs invisibly.

**Firebase is now ready.** You have 5 config values saved and a database with rules. Keep them handy for Phase 1.

---

# PART C — Build Phases (paste these into Claude Code, in order)

Work one phase at a time. After each phase, run its **Test** block. Do not advance until it passes.

---

## PHASE 0 — Scaffold the project

**Paste into Claude Code:**
```
Read /docs/01_BUILD_SPEC.md.

Scaffold a React + Vite + TypeScript project named "neon-arcade" for GitHub Pages,
with TS strict mode. Create the folder structure from the spec, wire the neon-orange
design tokens as CSS variables, and build a black + neon-orange landing screen with
"Create Room" and "Join by code" UI (non-functional for now). Configure vite.config.ts
with the correct base path for GitHub Pages. Create a .env.example with the Firebase
variable names. Make sure `npm run build` passes.
```

**Then set up the repo (terminal, one time):**
```
cd neon-arcade
git init
git add .
git commit -m "Phase 0: scaffold"
```
Create an empty repo on GitHub named `neon-arcade` (github.com → New repository → name it `neon-arcade` → Create, don't add a README). Then connect and push:
```
git remote add origin https://github.com/<YOUR-USERNAME>/neon-arcade.git
git branch -M main
git push -u origin main
```

**Test Phase 0:**
```
Run: npm run dev
Open the localhost URL it prints (usually http://localhost:5173)
✓ A black screen with neon-orange title renders
✓ "Create Room" and "Join by code" controls are visible
✓ In a separate terminal, `npm run build` finishes with no red TypeScript errors
```
If the build shows TS errors, paste them back into Claude Code and ask it to fix.

---

## PHASE 1 — Firebase + rooms

**First, create your `.env` file** (in the project root, next to `package.json`). Copy `.env.example` to `.env` and fill in the values you saved in Part B:
```
VITE_FB_API_KEY=AIza........
VITE_FB_AUTH_DOMAIN=neon-arcade-xxxx.firebaseapp.com
VITE_FB_DATABASE_URL=https://neon-arcade-xxxx-default-rtdb.firebaseio.com
VITE_FB_PROJECT_ID=neon-arcade-xxxx
VITE_FB_APP_ID=1:1234567890:web:abcdef123456
```
Make sure `.env` is listed in `.gitignore` (Claude Code should add it; confirm it's there so you don't commit it).

**Paste into Claude Code:**
```
Read /docs/01_BUILD_SPEC.md (Architecture + Firebase & Rooms sections).

Install firebase. Implement the Firebase layer and full room lifecycle: anonymous
auth on load, create room (generate a 4-char code, become host), join by code
(nickname + color + avatar picker), presence tracking with onDisconnect, host
migration when the host disconnects, and a live lobby that lists all online players
with their color/avatar. Use the RTDB schema exactly as specified. The lobby's
"Start Game" button is a stub for now. Read Firebase config from import.meta.env.
```

**Test Phase 1:**
```
Run: npm run dev
Open the localhost URL in TWO browser tabs (Tab A and Tab B).

Tab A: Click "Create Room"
  ✓ You get a 4-letter code (e.g. K7QF)
  ✓ You appear in the player list, marked as Host

Tab B: Enter that code, pick nickname + color, Join
  ✓ Both tabs show Tab B in the player list within ~1 second
  ✓ Player count updates live in both tabs

Close Tab A (the host):
  ✓ Tab B: the host badge moves to you
  ✓ Refresh Tab B: you're still in the room

Cross-check in Firebase console → Realtime Database:
  ✓ You can see rooms/{YOUR-CODE}/ with meta, players, presence nodes
```
**If something's off:**
- Nothing appears / permission errors → re-check the rules published in B4 and that Anonymous Auth is enabled (B5).
- Lag over a second → the realtime listener isn't subscribing; tell Claude Code.
- Host doesn't migrate → presence tracking issue; tell Claude Code.

**Commit:** `git add . && git commit -m "Phase 1: firebase + rooms" && git push`

---

## PHASE 2 — Plugin system + demo game

**Paste into Claude Code:**
```
Read /docs/02_GAME_CONTRACT.md and /docs/01_BUILD_SPEC.md.

Implement the game registry and loader, and the host's game-picker UI (enforcing each
game's min/max players — disable games that don't fit the current room size). Wire the
selected game into room state so all clients mount it together when the host starts.
Build the demo "Click Test" game from 02_GAME_CONTRACT.md to validate realtime
gameState sync end to end. The host can end the game, returning everyone to the lobby
and clearing gameState.
```

**Test Phase 2:**
```
Run: npm run dev, two tabs both joined to the same room (repeat the Phase 1 join).

Tab A (host): You see a game picker with "Click Test"; click Start
  ✓ Both tabs switch to the game view together
  ✓ The Click Test game loads in both

Both tabs: Click the button several times
  ✓ Your own count goes up instantly
  ✓ The shared total updates in real time in BOTH tabs
  ✓ Counts stay in sync (don't diverge)

Tab A (host): Click End
  ✓ Both tabs return to the lobby
  ✓ Player list reappears; a new game can be started
```
**If something's off:**
- Game won't load → registry lookup or Component wiring; tell Claude Code.
- Counts don't sync → gameState subscription or patchState; tell Claude Code.
- Can't return to lobby → endGame() isn't clearing status; tell Claude Code.

**Commit:** `git add . && git commit -m "Phase 2: plugin system + demo" && git push`

---

## PHASE 3+ — Add a real game (repeat per game)

When you want a new game, **come back to this Claude chat**, describe the game (rules, states, win condition, player count, turn-based vs real-time), and I'll hand you a filled-in version of this prompt:
```
Read /docs/02_GAME_CONTRACT.md.

Build a new game plugin "<GAME_NAME>" that implements the contract WITHOUT modifying
the shell. Declare its minPlayers/maxPlayers, mode (turn-based / real-time), and state
shape. Register it with one line in registry.ts. Game design:

<the game's rules, states, and win condition go here>

Verify it plays start to finish across its max players and returns to the lobby cleanly.
```

**Test each new game:**
```
✓ Picker disables the game if the room has fewer than minPlayers
✓ Picker disables it if more than maxPlayers
✓ Game plays across its supported range
✓ Turns happen in the right order (turn-based) / all inputs sync (real-time)
✓ Win/end condition triggers correctly
✓ Returns to lobby cleanly
✓ The shell was NOT modified (if it was, that's a smell — the contract should have flexed instead)
```

**Commit each game:** `git add . && git commit -m "Add <game> game" && git push`

---

# PART D — Deploy to GitHub Pages (free hosting)

You can deploy after Phase 0 and re-deploy anytime. Two methods — pick one.

## Method 1 — Automatic (GitHub Actions, recommended)
1. Make sure Claude Code created `.github/workflows/deploy.yml` (it's part of the Phase 0 scaffold per the spec). If not, ask it to, referencing `01_BUILD_SPEC.md`.
2. On GitHub, go to your repo → **Settings → Pages** → under "Build and deployment", set **Source = GitHub Actions**.
3. Add your Firebase values as secrets: repo → **Settings → Secrets and variables → Actions → New repository secret**. Add one each for:
   `VITE_FB_API_KEY`, `VITE_FB_AUTH_DOMAIN`, `VITE_FB_DATABASE_URL`, `VITE_FB_PROJECT_ID`, `VITE_FB_APP_ID` (same values as your `.env`).
4. Push to `main`:
   ```
   git add . && git commit -m "Deploy" && git push
   ```
5. Go to the repo's **Actions** tab — watch the deploy run. When it's green, your site is live at:
   `https://<YOUR-USERNAME>.github.io/neon-arcade/`

## Method 2 — Manual (gh-pages)
```
npm run deploy
```
(Requires the `deploy` script from the spec.) Then set **Settings → Pages → Source = gh-pages branch**. Uses your local `.env` at build time.

## Test the live site
```
Open https://<YOUR-USERNAME>.github.io/neon-arcade/
  ✓ The page loads with styling (no broken/missing assets)
Open it again in an incognito window (forces a fresh session)
  ✓ Create a room in one window, join from the other
  ✓ Realtime sync works exactly like it did on localhost
```
**If assets are broken/blank:** the `base` path in `vite.config.ts` doesn't match the repo name — tell Claude Code to fix it to `/neon-arcade/`.

---

# PART E — Everyday Workflow (reference)

Once set up, the loop for any change is:
```
1. npm run dev                     # work locally
2. test in two tabs                # verify realtime behavior
3. git add . && git commit -m "…"  # save
4. git push                        # auto-deploys (Method 1)
```

**Two-tab tip:** put the tabs side by side (split screen). Type in one, watch the other update without switching focus — much faster than alt-tabbing. To simulate a truly separate player, use one normal tab and one incognito tab so they get different sessions.

**Test on your phone:** with `npm run dev` running, find your computer's local IP and open `http://<that-ip>:5173` on your phone (same Wi-Fi). Good for checking mobile layout and testing with a real second device.

---

# Conventions (every phase)
- TS strict; no `any` in shell code.
- All shared state lives in RTDB; React state is UI-only.
- Shell never imports from a game folder. Games import the contract, not shell internals.
- Neon tokens only — no hardcoded hex outside the token file.
- Every game declares `minPlayers`/`maxPlayers`; the lobby enforces them.
- Host authority: only the host writes `selectedGame` and `status`.
- After Phase 2 the shell is frozen. If a game seems to need a shell change, extend the contract instead.

# Quick troubleshooting index
- **"command not found: npm/node"** → Node not installed or PATH not refreshed (A1); restart terminal.
- **Build fails with TS errors** → paste the errors into Claude Code.
- **Blank page / permission denied in app** → RTDB rules not published (B4) or Anonymous Auth off (B5).
- **Players don't sync / lag** → realtime listener not subscribing; tell Claude Code.
- **Live site blank, works locally** → wrong `base` path in vite.config.ts (should be `/neon-arcade/`).
- **`.env` values not picked up** → variable names must start with `VITE_`; restart `npm run dev` after editing `.env`.
