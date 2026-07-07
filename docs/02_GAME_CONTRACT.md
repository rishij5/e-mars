# 02 — Game Contract

The interface **every** game implements. Get this right and adding a game is mechanical: one folder, one registry line. Reference this doc every time you build a game.

## The contract
Each game lives in `src/games/<gameId>/` and exports a `GamePlugin` from its `index.ts`.

```ts
// src/games/types.ts  (shell-owned; games import this)
import type React from "react";

export interface GameMeta {
  id: string;            // stable unique id, e.g. "trivia"
  name: string;          // display name
  description: string;   // one line for the picker
  minPlayers: number;    // lobby enforces
  maxPlayers: number;    // lobby enforces (can be 10+)
  mode: "turn-based" | "real-time";
  icon?: string;         // emoji or asset id
}

export interface PlayerPublic {
  id: string;
  nickname: string;
  color: string;
  avatar: string;
  online: boolean;
}

// What the shell hands every game component.
export interface GameContext<TState = unknown> {
  roomCode: string;
  selfId: string;                 // this client's uid
  isHost: boolean;
  players: PlayerPublic[];        // online players, ordered by joinedAt
  state: TState | null;           // live gameState from RTDB
  setState: (updater: TState | ((prev: TState | null) => TState)) => Promise<void>;
  patchState: (partial: Partial<TState>) => Promise<void>; // shallow merge
  endGame: () => Promise<void>;   // host-only; returns room to lobby
}

export interface GamePlugin<TState = unknown> {
  meta: GameMeta;
  initState: (players: PlayerPublic[]) => TState; // host runs on start
  Component: React.ComponentType<GameContext<TState>>;
}
```

## What the shell provides (so games skip plumbing)
- **`state` / `setState` / `patchState`** — typed binding to `rooms/{code}/gameState`. Shell subscribes and re-renders; games never touch Firebase directly.
- **`players`** — live, presence-filtered list.
- **`isHost` / `selfId`** — identity for gating host-only actions.
- **`endGame()`** — clears `gameState`, sets status back to `lobby` (host-only; no-op otherwise).

## What a game must do
1. **Declare `meta`** with honest `minPlayers`/`maxPlayers`/`mode`.
2. **Implement `initState(players)`** — pure function returning starting state (deal cards, set first turn, zero scores).
3. **Implement `Component`** — render from `state`, write via `patchState`/`setState`:
   - *Turn-based:* keep `turnPlayerId` in state; a client only allows its move when `state.turnPlayerId === selfId`; others render read-only.
   - *Real-time:* each client writes its own keyed slice (e.g. `patchState({ inputs: { [selfId]: ... } })`); derive the shared view from all inputs.
4. **Handle end** — show results; host calls `endGame()` (or a host-executed timer) to return to lobby.

## State-writing rules
- Don't blindly overwrite whole `gameState` from a non-host during play — you'll clobber others. Prefer `patchState` on your own keyed slice.
- Turn authority lives in state (`turnPlayerId`), checked client-side. A static free host can't do server-side anti-cheat; if a game cares, note the tradeoff in its prompt.
- Keep state small — store what's needed to render, not full history.

## Registering a game
```ts
// src/games/registry.ts
import type { GamePlugin } from "./types";
import { demoGame } from "./_demo";
// import { triviaGame } from "./trivia";

export const GAME_REGISTRY: GamePlugin<any>[] = [
  demoGame,
  // triviaGame,
];

export const getGame = (id: string) =>
  GAME_REGISTRY.find(g => g.meta.id === id) ?? null;
```
The host's picker maps over `GAME_REGISTRY`, disabling any game whose min/max don't fit current room size.

## Demo game — validates the whole shell (real-time, everyone writes)
```ts
// src/games/_demo/types.ts
export interface DemoState { clicks: Record<string, number>; }
```
```tsx
// src/games/_demo/DemoGame.tsx
import type { GameContext } from "../types";
import type { DemoState } from "./types";

export function DemoGame(ctx: GameContext<DemoState>) {
  const { state, patchState, selfId, isHost, endGame } = ctx;
  const mine = state?.clicks?.[selfId] ?? 0;
  const total = Object.values(state?.clicks ?? {}).reduce((a, b) => a + b, 0);
  const click = () =>
    patchState({ clicks: { ...(state?.clicks ?? {}), [selfId]: mine + 1 } });
  return (
    <div>
      <h2>Everyone clicks!</h2>
      <p>Total: {total}</p>
      <button onClick={click}>Click ({mine})</button>
      {isHost && <button onClick={endGame}>End</button>}
    </div>
  );
}
```
```ts
// src/games/_demo/index.ts
import type { GamePlugin } from "../types";
import type { DemoState } from "./types";
import { DemoGame } from "./DemoGame";

export const demoGame: GamePlugin<DemoState> = {
  meta: {
    id: "demo",
    name: "Click Test",
    description: "Demo that proves realtime sync works.",
    minPlayers: 1, maxPlayers: 20, mode: "real-time", icon: "👆",
  },
  initState: () => ({ clicks: {} }),
  Component: DemoGame,
};
```

## Checklist for any new game
- [ ] `src/games/<id>/` is self-contained.
- [ ] Exports a `GamePlugin` from `index.ts`.
- [ ] `meta` has correct min/max/mode.
- [ ] `initState` is pure, returns valid starting state.
- [ ] Component reads only from `ctx`, writes only via `ctx`.
- [ ] No imports from `shell/` internals or other games.
- [ ] One line added to `registry.ts`.
- [ ] Verified across max players; returns to lobby cleanly.

---

## Bringing me a game to build
Tell me the game's rules, states, win condition, player count, and turn-based vs real-time. I'll produce a Phase 3 prompt block you paste into Claude Code with this doc. Keep each game's design confined to its `gameState` shape so the shell never changes.
