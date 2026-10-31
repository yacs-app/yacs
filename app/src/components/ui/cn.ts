import classnames, { type Value as ClassValue } from "classnames";
import { twMerge } from "tailwind-merge";

export type { ClassValue };

export function cn(...inputs: ClassValue[]): string {
  return twMerge(classnames(inputs));
}
