import { useDispatch, useSelector } from "react-redux";
import { AppState, Dispatch } from "../../store";
import { UPDATE_USER } from "../../store/auth/types";
import { IProfile } from "../../store/profile/types";

export function useProfile() {
    const dispatch = useDispatch<Dispatch>();
    const profile = useSelector<AppState, IProfile>((state) => state.auth.user!);
    return [profile, (payload: Partial<IProfile>) => dispatch({ type: UPDATE_USER, payload })] as const;
}
