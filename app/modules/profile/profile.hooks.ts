import { useDispatch, useSelector } from "react-redux";
import { AppState, Dispatch } from "../../store";
import { UPDATE_USER } from "../../store/auth/types";
import { IProfile } from "../../store/profile/types";
import { IDevice } from "../device/device.api";

export function useProfile() {
    const dispatch = useDispatch<Dispatch>();
    const profile = useSelector<AppState, IProfile>((state) => state.auth.user!);
    return [profile, (payload: Partial<IProfile>) => dispatch({ type: UPDATE_USER, payload })] as const;
}

export function useDevice() {
    const dispatch = useDispatch<Dispatch>();
    const device = useSelector<AppState, IDevice>((state) => state.auth.device! as any);
    return [device] as const;
}
