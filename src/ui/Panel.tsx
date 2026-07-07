import type { HTMLAttributes } from "react";
import { cx } from "../lib/classNames";
import "./ui.css";

export function Panel({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("panel", className)} {...rest} />;
}
