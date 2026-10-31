import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

const breakpoints = {
  mobile: 768,
  tablet: 1280,
};

export type Breakpoint = keyof typeof breakpoints;

const queries = new Map<Breakpoint, MediaQueryList>();

function getQuery(type: Breakpoint) {
  let query = queries.get(type);
  if (!query) {
    query = window.matchMedia(`(max-width: ${breakpoints[type]}px)`);
    queries.set(type, query);
  }
  return query;
}

export function useScreen(type: Breakpoint) {
  const query = getQuery(type);
  const subscribe = useCallback(
    (onChange: () => void) => {
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => query.matches);
}

export function useVisibilityFn(callback: (is: boolean) => void) {
  useEffect(() => {
    function handleVisibility() {
      callback(document.visibilityState === "visible");
    }
    window.addEventListener("visibilitychange", handleVisibility);
    return () => window.removeEventListener("visibilitychange", handleVisibility);
  }, []);
}

export function useVisibility() {
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  useEffect(() => {
    function handleVisibilityChange() {
      setVisible(document.visibilityState === "visible");
    }
    window.addEventListener("visibilitychange", handleVisibilityChange);
    return () => window.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);
  return visible;
}
