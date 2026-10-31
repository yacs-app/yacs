import { useEffect, useRef } from "react";
import { useProfile } from "src/profile/profile.hooks";
import { disallowDiscoverable, getLocation, updateLocation } from "../discover.api";

interface ScheduleOption {
  updatedAt: Date;
  interval: number;
}
function useSchedule({ updatedAt, interval }: ScheduleOption, cb: () => any) {
  const timer = useRef<any>(null);
  function clearTimer() {
    if (timer.current) {
      clearTimeout(timer.current);
    }
  }
  useEffect(() => {
    clearTimer();
    const diff = Date.now() - updatedAt.getTime();
    if (diff > interval) {
      cb();
    } else {
      timer.current = setTimeout(cb, interval - diff);
    }
    return () => clearTimer();
  }, [updatedAt]);
}

interface IUpdateLocationProps {
  interval: number;
}
export function UpdateLocation({ interval: seconds }: IUpdateLocationProps) {
  const [{ discover }, updateProfile] = useProfile();
  async function handleUpdateLocation() {
    try {
      await updateLocation((await getLocation()).coords);
      updateProfile({ discover: { ...discover, updatedAt: new Date() } });
    } catch (err) {
      if (err instanceof GeolocationPositionError && err.PERMISSION_DENIED) {
        updateProfile({ discover: { ...discover, enabled: false } });
        await disallowDiscoverable();
        return;
      }
      throw err;
    }
  }
  useSchedule({ updatedAt: discover.updatedAt, interval: seconds * 1000 }, handleUpdateLocation);
  return null;
}
