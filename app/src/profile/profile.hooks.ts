import { useDispatch, useSelector } from "src/store/hooks";
import { UPDATE_USER } from "../auth/types";
import type { IProfile } from "./types";

export function useProfile() {
  const dispatch = useDispatch();
  const profile = useSelector((state) => state.auth.user!);
  return [profile, (payload: Partial<IProfile>) => dispatch({ type: UPDATE_USER, payload })] as const;
}

export function useDevice() {
  const device = useSelector((state) => state.auth.device!);
  return [device] as const;
}
