import { useEffect, useState } from "react";
import { getLocationPermission, watchLocationPermission, type LocationPermission } from "./api";

type StopWatching = () => void;

export function useLocationPermission() {
  const [permission, setPermission] = useState<LocationPermission>("prompt");
  useEffect(() => {
    let stopWatching: StopWatching | undefined;
    let active = true;
    getLocationPermission().then((state) => active && setPermission(state));
    watchLocationPermission(setPermission).then((stop) => {
      if (active) {
        stopWatching = stop;
      } else {
        stop?.();
      }
    });
    return () => {
      active = false;
      stopWatching?.();
    };
  }, []);
  return [permission, setPermission] as const;
}
