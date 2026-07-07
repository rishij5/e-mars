import { cx } from "../lib/classNames";
import "./ui.css";

export interface AvatarProps {
  emoji: string;
  color: string;
  className?: string;
}

export function Avatar({ emoji, color, className }: AvatarProps) {
  return (
    <span className={cx("avatar", className)} style={{ borderColor: color }}>
      {emoji}
    </span>
  );
}
