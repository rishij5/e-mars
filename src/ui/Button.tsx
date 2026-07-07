import type { ButtonHTMLAttributes } from "react";
import { cx } from "../lib/classNames";
import "./ui.css";

export type ButtonVariant = "primary" | "ghost" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = "primary", className, ...rest }: ButtonProps) {
  return <button className={cx("btn", `btn-${variant}`, className)} {...rest} />;
}
