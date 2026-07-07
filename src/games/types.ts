import type React from "react";

export interface GameMeta {
  id: string; // stable unique id, e.g. "trivia"
  name: string; // display name
  description: string; // one line for the picker
  minPlayers: number; // lobby enforces
  maxPlayers: number; // lobby enforces (can be 10+)
  mode: "turn-based" | "real-time";
  icon?: string; // emoji or asset id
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
  selfId: string; // this client's uid
  isHost: boolean;
  players: PlayerPublic[]; // online players, ordered by joinedAt
  state: TState | null; // live gameState from RTDB
  setState: (updater: TState | ((prev: TState | null) => TState)) => Promise<void>;
  patchState: (partial: Partial<TState>) => Promise<void>; // shallow merge
  endGame: () => Promise<void>; // host-only; returns room to lobby
}

export interface GamePlugin<TState = unknown> {
  meta: GameMeta;
  initState: (players: PlayerPublic[]) => TState; // host runs on start
  Component: React.ComponentType<GameContext<TState>>;
}
