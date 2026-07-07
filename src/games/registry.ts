import type { GamePlugin } from "./types";
// Phase 2: import { demoGame } from "./_demo";

export const GAME_REGISTRY: GamePlugin<any>[] = [
  // demoGame,
];

export const getGame = (id: string) => GAME_REGISTRY.find((g) => g.meta.id === id) ?? null;
