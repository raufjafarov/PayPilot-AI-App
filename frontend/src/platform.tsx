import type { ReactNode } from "react";
import type { Vault } from "./model.ts";
export type PanelProps = {
  children: ReactNode;
  kind?:
    | "page"
    | "grid"
    | "row"
    | "panel"
    | "hero"
    | "stack"
    | "nav"
    | "head"
    | "brand"
    | "bar"
    | "column";
};
export type TextProps = {
  children: ReactNode;
  kind?:
    "title" | "big" | "caption" | "label" | "good" | "warn" | "body" | "logo";
};
export type ActionProps = {
  label: string;
  press: () => void;
  active?: boolean;
  primary?: boolean;
  disabled?: boolean;
};
export type FieldProps = {
  label: string;
  value: string;
  set: (s: string) => void;
  numeric?: boolean;
  secret?: boolean;
  hint?: string;
  multi?: boolean;
};
export const vault: Vault = {
  getItem: async (k) => localStorage.getItem(k),
  setItem: async (k, v) => localStorage.setItem(k, v),
  removeItem: async (k) => localStorage.removeItem(k),
};
export const authStorage = undefined;
export function Panel({ children, kind = "stack" }: PanelProps) {
  return <div className={kind}>{children}</div>;
}
export function Text({ children, kind = "body" }: TextProps) {
  return <div className={kind}>{children}</div>;
}
export function Action({
  label,
  press,
  active,
  primary,
  disabled,
}: ActionProps) {
  return (
    <button
      disabled={disabled}
      aria-pressed={active}
      className={primary ? "primary" : active ? "active" : ""}
      onClick={press}
    >
      {label}
    </button>
  );
}
export function Field({
  label,
  value,
  set,
  numeric,
  secret,
  hint,
  multi,
}: FieldProps) {
  return (
    <label>
      {label}
      {multi ? (
        <textarea
          maxLength={500000}
          rows={5}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <input
          autoComplete="off"
          placeholder={hint}
          type={secret ? "password" : "text"}
          inputMode={numeric ? "decimal" : "text"}
          value={value}
          maxLength={numeric ? 12 : 500}
          onChange={(e) => set(e.target.value)}
        />
      )}
    </label>
  );
}
