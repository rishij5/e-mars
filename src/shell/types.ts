export type RoomStatus = "lobby" | "in-game";

export interface RoomMeta {
  createdAt: number;
  hostId: string;
  status: RoomStatus;
  selectedGame: string | null;
}

export interface Player {
  nickname: string;
  color: string;
  avatar: string;
  joinedAt: number;
  online: boolean;
}

export interface Room {
  meta: RoomMeta;
  players: Record<string, Player>;
  presence: Record<string, number>;
  gameState: unknown;
}
