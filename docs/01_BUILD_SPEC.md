# 01 — Build Spec

Everything about the shell in one place: architecture, Firebase, design system, deployment. The game interface is separate in `02_GAME_CONTRACT.md`.

---

# Architecture

## Principles
1. **Static-first.** Runs entirely in the browser; the only backend is Firebase Realtime Database (RTDB), called from the client.
2. **Shell + plugins.** A stable shell handles rooms/players/presence/navigation. Games are plugins that register in and never require shell changes.
3. **RTDB is the source of truth for shared state.** React state is UI-only — if two players must agree on it, it lives in RTDB.
4. **Host authority.** One player is host; only the host selects games and sets room status. Host migrates automatically on disconnect.

## Folder structure
```
neon-arcade/
├─ docs/                       # the 3 planning docs
├─ public/                     # static assets, fonts, favicon
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx                  # top-level view switch: landing / lobby / game
│  ├─ shell/                   # THE SHELL — games never modify this
│  │  ├─ firebase.ts           # Firebase init + RTDB handle
│  │  ├─ room/
│  │  │  ├─ roomApi.ts         # create / join / leave / host migration
│  │  │  ├─ useRoom.ts         # subscribe to room, expose typed state
│  │  │  ├─ presence.ts        # onDisconnect presence tracking
│  │  │  └─ roomCode.ts        # code generation + validation
│  │  ├─ player/
│  │  │  ├─ playerApi.ts       # set nickname / color / avatar
│  │  │  └─ useSelf.ts         # current player's id + profile
│  │  ├─ screens/
│  │  │  ├─ LandingScreen.tsx  # create or join
│  │  │  ├─ LobbyScreen.tsx    # player list + host game picker
│  │  │  └─ GameHost.tsx       # mounts the active game plugin
│  │  └─ types.ts              # Room, Player, RoomStatus
│  ├─ games/
│  │  ├─ registry.ts           # central array of registered games
│  │  └─ _demo/                # Click Test demo (see 02_GAME_CONTRACT.md)
│  ├─ ui/                      # neon primitives: Button, Panel, PlayerBadge…
│  ├─ styles/
│  │  ├─ tokens.css            # design tokens (below)
│  │  └─ global.css
│  └─ lib/                     # generic helpers
├─ .env.example
├─ vite.config.ts
├─ tsconfig.json               # strict: true
└─ package.json
```

## Three views (driven by RTDB state, no URL router)
- **Landing** — no room. Create (become host) or enter a code to join.
- **Lobby** — in a room, `status === "lobby"`. All players listed; host sees game picker.
- **Game** — `status === "in-game"`. `GameHost` looks up `selectedGame` in the registry and mounts it. Game end / host action returns status to `lobby`. Transitions come from RTDB, so all clients move together.

## Dependency rules
- `shell/` imports from `ui/`, `lib/`, `styles/`, `types` — **never from `games/`**.
- `games/*` import `ui/`, `lib/`, `styles/`, and the contract types only — never shell internals.
- `registry.ts` is the one place each game's `index.ts` is imported. Adding a game = one line here.

---

# Firebase & Rooms

## Why RTDB
Static host needs a client-hittable realtime backend. RTDB gives authless usage, sub-second fan-out, easy `onDisconnect` presence, and a generous free tier (~100 concurrent connections, 1 GB stored).

## One-time setup
1. Create a project at console.firebase.google.com.
2. Add a **Web app**; copy the config.
3. Enable **Realtime Database** (not Firestore); start locked, paste rules below.
4. Enable **Anonymous Authentication** (Auth → Sign-in method → Anonymous) — gives each player a session `uid` with no login UI. Used only to key presence and enforce host-write rules; players still just type a nickname.

## Config (safe to expose, but keep in env)
Firebase web config is a public identifier, not a secret — security comes from RTDB rules, not hiding it. Store in Vite env anyway for clean swaps.

`.env.example`:
```
VITE_FB_API_KEY=
VITE_FB_AUTH_DOMAIN=
VITE_FB_DATABASE_URL=
VITE_FB_PROJECT_ID=
VITE_FB_APP_ID=
```
`firebase.ts` reads `import.meta.env.VITE_FB_*`. Real values go in git-ignored `.env` (local) and Actions secrets (deploy).

## RTDB schema
```
rooms/
  {ROOMCODE}/                    # e.g. "K7QF"
    meta/
      createdAt: <timestamp>
      hostId: <uid>
      status: "lobby" | "in-game"
      selectedGame: <gameId|null>
    players/
      {uid}/
        nickname, color, avatar, joinedAt, online
    presence/
      {uid}: <timestamp>         # onDisconnect clears this
    gameState/                   # owned by the active game plugin
      ...
```

## Room lifecycle
- **Create (host):** anon sign-in → uid; generate code, confirm free; write `meta` (host=uid, status=lobby, selectedGame=null); write self into `players`; set presence; go to lobby.
- **Join:** anon sign-in → uid; validate code exists; write self into `players` (nickname+color+avatar); set presence; go to lobby.
- **Presence:** on join set `presence/{uid}=serverTimestamp()`, register `onDisconnect(presence/{uid}).remove()` and `onDisconnect(players/{uid}/online).set(false)`.
- **Host migration:** all clients watch `meta/hostId` + `players`. If host presence drops, the online player with the earliest `joinedAt` writes its own uid to `meta/hostId`. Rules permit this only when the current host is offline.
- **Start game (host):** write `meta/selectedGame`, then `meta/status="in-game"`; host writes initial `gameState` via the game's `initState`.
- **Return to lobby:** set `gameState=null`, `meta/status="lobby"`.
- **Cleanup:** when `players` empties, last client removes `rooms/{code}`.

## Room codes
4 chars, uppercase, from an unambiguous alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no O/0, I/1/L). Generate → check `meta` doesn't exist → retry on collision. Validate join input against same alphabet/length.

## Security rules (paste into RTDB Rules)
Anyone authed can read a room; players write only their own player/presence node; only the host writes sensitive meta; migration allowed only when host is offline; gameState writable by any member (games needing stricter authority enforce it in game logic).
```json
{
  "rules": {
    "rooms": {
      "$code": {
        ".read": "auth != null",
        "meta": {
          ".write": "auth != null && ( !data.exists() || data.child('hostId').val() === auth.uid || !root.child('rooms').child($code).child('presence').child(data.child('hostId').val()).exists() )",
          "hostId":       { ".validate": "newData.isString()" },
          "status":       { ".validate": "newData.val() === 'lobby' || newData.val() === 'in-game'" },
          "selectedGame": { ".validate": "newData.isString() || newData.val() === null" },
          "createdAt":    { ".validate": "newData.isNumber()" }
        },
        "players": {
          "$uid": {
            ".write": "auth != null && auth.uid === $uid",
            "nickname": { ".validate": "newData.isString() && newData.val().length <= 20" },
            "color":    { ".validate": "newData.isString()" },
            "avatar":   { ".validate": "newData.isString()" },
            "joinedAt": { ".validate": "newData.isNumber()" },
            "online":   { ".validate": "newData.isBoolean()" }
          }
        },
        "presence": {
          "$uid": { ".write": "auth != null && auth.uid === $uid" }
        },
        "gameState": { ".write": "auth != null" }
      }
    }
  }
}
```

## Free-tier hygiene
Keep `gameState` small; remove empty rooms; optionally add a TTL Cloud Function later to delete old rooms (separate from Pages, still free).

---

# Design System (Black & Neon Orange)

Near-black canvas, one dominant neon-orange accent, generous glow, sharp geometry. Keep the shell to a single accent hue; games may add their own internal accents.

## Tokens — `src/styles/tokens.css` (single source of color truth; no hardcoded hex elsewhere)
```css
:root {
  --bg-0:#0a0a0b; --bg-1:#121214; --bg-2:#1b1b1f; --bg-3:#26262c;
  --neon:#ff6a00; --neon-bright:#ff8c2b; --neon-dim:#cc5500; --neon-deep:#7a3300;
  --text-hi:#f5f5f7; --text-mid:#b5b5bd; --text-lo:#74747e;
  --ok:#2bd47a; --warn:#ffcf3a; --err:#ff3b5c;
  --glow-neon:0 0 8px rgba(255,106,0,.55), 0 0 20px rgba(255,106,0,.3);
  --glow-soft:0 0 6px rgba(255,106,0,.35);
  --radius-sm:6px; --radius-md:10px; --radius-lg:16px;
  --border:1px solid var(--bg-3); --border-neon:1px solid var(--neon);
  --font-display:"Orbitron",system-ui,sans-serif;
  --font-body:"Inter",system-ui,sans-serif;
  --font-mono:"JetBrains Mono",ui-monospace,monospace;
  --s-1:4px; --s-2:8px; --s-3:12px; --s-4:16px; --s-5:24px; --s-6:32px; --s-8:48px;
}
```
Load Orbitron + Inter + JetBrains Mono from Google Fonts in `index.html`, or self-host in `public/` for a fully static/offline deploy.

## Global feel
Body: `--bg-0` bg, `--text-hi` text, `--font-body`. Optional faint scanline/grid backdrop at ~3% opacity for arcade texture. Focus states use `--glow-soft` outlines — never remove focus visibility.

## Core components (`src/ui/`), token-driven
- **Button** — `primary` (filled neon, dark text, glow on hover), `ghost` (transparent, neon border+text), `danger` (`--err`).
- **Panel** — `--bg-1`, `--border`, `--radius-md`; base container.
- **Input** — `--bg-2`, neon focus ring. Join-code input uses `--font-mono`, large, letter-spaced, auto-uppercase.
- **RoomCodeDisplay** — big mono code + copy button, neon underline glow.
- **PlayerBadge** — pill with player's `color` accent, nickname, online dot (`--ok`/`--text-lo`).
- **Avatar** — chosen emoji/SVG ringed in the player's color.

## Player color palette (stored as `player.color`, distinct on black)
`#ff6a00 #ff2e63 #ffd23f #2bd47a #35c1ff #a56bff #ff8c2b #7dff5c`. Shell chrome stays orange; player colors differentiate people.

## Layout
- **Landing:** centered card, big glowing display title; "Create Room" (primary) + code input & "Join" (ghost).
- **Lobby:** header with copyable mono room code + player count; grid of PlayerBadges; host sees game-picker cards + "Start"; others see "Waiting for host…".
- **Game:** thin top bar (room code, host's back-to-lobby, player strip); rest of viewport is the game.

## Motion & a11y
120–180ms ease on hover/press; reserve bigger animation for moments (game start, join, win). Contrast: neon orange only for large/bold text; body uses `--text-hi`/`--text-mid`. Never signal state by color alone. Respect `prefers-reduced-motion`.

---

# Deployment (Vite → GitHub Pages)

## Base path
Project sites serve from `https://<user>.github.io/<repo>/`, so set Vite `base`.
```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const REPO = "neon-arcade"; // "/" for a user/custom-domain site
export default defineConfig({
  plugins: [react()],
  base: process.env.NODE_ENV === "production" ? `/${REPO}/` : "/",
});
```

## Routing
Use **no URL router** — the three views come from RTDB + local state, not paths. This avoids Pages 404s on refresh. If you later want shareable links, read `?room=CODE` from `location.search` (query strings work on Pages); don't use path routing without the `404.html` hack.

## Deploy via GitHub Actions (recommended)
Settings → Pages → Source: **GitHub Actions**. `.github/workflows/deploy.yml`:
```yaml
name: Deploy to GitHub Pages
on: { push: { branches: [main] } }
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npm run build
        env:
          VITE_FB_API_KEY: ${{ secrets.VITE_FB_API_KEY }}
          VITE_FB_AUTH_DOMAIN: ${{ secrets.VITE_FB_AUTH_DOMAIN }}
          VITE_FB_DATABASE_URL: ${{ secrets.VITE_FB_DATABASE_URL }}
          VITE_FB_PROJECT_ID: ${{ secrets.VITE_FB_PROJECT_ID }}
          VITE_FB_APP_ID: ${{ secrets.VITE_FB_APP_ID }}
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: "${{ steps.deployment.outputs.page_url }}" }
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```
Add `VITE_FB_*` under Settings → Secrets and variables → Actions.

## Alternative: manual gh-pages
`npm i -D gh-pages`, add script `"deploy": "npm run build && gh-pages -d dist"`, run it, set Pages source to `gh-pages` branch. Uses your local `.env` at build time.

## Pre-deploy checklist
- [ ] `base` matches repo name (or `/`).
- [ ] `npm run build` passes, no TS errors.
- [ ] Firebase env vars present (Actions secrets or local `.env`).
- [ ] RTDB rules published; Anonymous Auth enabled.
- [ ] Two devices: create a room in one, join in the other, confirm realtime sync.
