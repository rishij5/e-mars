import { cx } from "../lib/classNames";
import "./ui.css";

export interface RoomCodeDisplayProps {
  code: string;
  className?: string;
}

export function RoomCodeDisplay({ code, className }: RoomCodeDisplayProps) {
  return (
    <div className={cx("room-code-display", className)}>
      <span>{code}</span>
      <button
        type="button"
        className="room-code-display__copy"
        onClick={() => navigator.clipboard?.writeText(code)}
      >
        Copy
      </button>
    </div>
  );
}
