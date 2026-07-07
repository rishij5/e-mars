import { cx } from "../lib/classNames";
import "./ui.css";

export interface PlayerBadgeProps {
  nickname: string;
  color: string;
  online: boolean;
  className?: string;
}

export function PlayerBadge({ nickname, color, online, className }: PlayerBadgeProps) {
  return (
    <span className={cx("player-badge", className)} style={{ borderColor: color }}>
      <span
        className="player-badge__dot"
        style={{ background: online ? "var(--ok)" : "var(--text-lo)" }}
      />
      <span style={{ color }}>{nickname}</span>
    </span>
  );
}
