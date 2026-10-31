export function env(name: string, fallback?: string): string {
  const value = env.optional(name);
  if (value) {
    return value;
  }
  if (fallback === undefined) {
    throw new Error(`${name} environment variable is required`);
  }
  return fallback;
}

type NumberParser = (raw: string) => number;

const TRUE_VALUES = new Set(["true", "1", "yes", "on"]);
const FALSE_VALUES = new Set(["false", "0", "no", "off"]);

export namespace env {
  export function optional(name: string): string | undefined {
    return process.env[name]?.trim() || undefined;
  }

  function numeric(name: string, fallback: number | undefined, parse: NumberParser, kind: string) {
    if (optional(name) === undefined && fallback !== undefined) {
      return fallback;
    }
    const value = parse(env(name));
    if (Number.isNaN(value)) {
      throw new Error(`${name} environment variable must be ${kind}`);
    }
    return value;
  }

  export function number(name: string, fallback?: number): number {
    return numeric(name, fallback, Number, "a number");
  }

  export function int(name: string, fallback?: number): number {
    return numeric(name, fallback, (raw) => parseInt(raw, 10), "an integer");
  }

  export function bool(name: string, fallback?: boolean): boolean {
    const value = optional(name);
    if (value === undefined && fallback !== undefined) {
      return fallback;
    }
    const raw = env(name).toLowerCase();
    if (TRUE_VALUES.has(raw)) {
      return true;
    }
    if (FALSE_VALUES.has(raw)) {
      return false;
    }
    throw new Error(`${name} environment variable must be a boolean (true/false, 1/0, yes/no, on/off)`);
  }

  const urlCache = new Map<string, URL>();

  export function url(name: string, fallback?: string | URL, base?: string | URL): URL {
    const raw = optional(name);
    if (!raw && fallback === undefined) {
      throw new Error(`${name} environment variable is required`);
    }
    const value = raw ?? (fallback instanceof URL ? fallback.href : fallback!);
    const baseKey = base instanceof URL ? base.href : (base ?? "");
    const cacheKey = `${value}=${baseKey}`;
    const cached = urlCache.get(cacheKey);
    if (cached) {
      return cached;
    }
    try {
      const trimmed = value.trim();
      const normalized = trimmed.startsWith("file://.")
        ? trimmed.slice(7)
        : trimmed.startsWith("file:///.")
          ? trimmed.slice(8)
          : trimmed;
      const parsed = new URL(normalized, base);
      urlCache.set(cacheKey, parsed);
      return parsed;
    } catch {
      throw new Error(`${name} environment variable must be a valid URL`);
    }
  }

  export function strings(name: string): string[] {
    return (process.env[name] ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
  }
}
