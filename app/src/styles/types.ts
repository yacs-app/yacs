import type { CSSProperties } from "react";

export type Orientation = "ttb" | "trtbl" | "rtl" | "brttl" | "btt" | "blttr" | "ltr" | "tltbr" | "radialIn" | "radialOut";

export type GlobalValues = "auto" | "inherit" | "initial" | "revert" | "revert-layer" | "unset";
export type GlobalSpacing = "min-content" | "max-content" | "fit-content";
export type CSSPercent = `${number}%`;
export type CSSVar = `var(--${string})`;
export type CSSPropertyNames = keyof CSSProperties;

export interface ThemeFont {
  typeface: string;
  category: "serif" | "sans-serif" | "cursive" | "monospace";
  fallback?: string;
  name: string;
  url?: string;
}

export type SideX = "left" | "right";
export type SideY = "top" | "bottom";
export type Axis = "x" | "y";
export type Side = SideX | SideY;
export type Edge = SideY | SideX | `${SideY}-${SideX}`;
export type Direction = "start" | "end";
export type Dict<T = string> = Record<string, T>;
export type TableAxis = "row" | "column";
