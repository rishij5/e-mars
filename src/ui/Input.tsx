import type { ChangeEvent, InputHTMLAttributes } from "react";
import { cx } from "../lib/classNames";
import "./ui.css";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Join-code style: mono, large, letter-spaced, auto-uppercase. */
  code?: boolean;
}

export function Input({ code, className, onChange, ...rest }: InputProps) {
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    if (code) e.target.value = e.target.value.toUpperCase();
    onChange?.(e);
  }

  return (
    <input
      className={cx("input", code && "input-code", className)}
      onChange={handleChange}
      {...rest}
    />
  );
}
