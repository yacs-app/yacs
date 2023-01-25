import { useDispatch, useSelector } from "react-redux";
import { AppState, Dispatch } from "../store";
import { UPDATE_USER } from "../auth/types";
import { IProfile } from "./types";
import { IDevice } from "../device/device.api";
import { useNotification } from "../notification/notification.hooks";
import { useActiveConversation } from "../conversation/conversation.hooks";
import * as messageAction from "../message/message.action";

export function useProfile() {
    const dispatch = useDispatch<Dispatch>();
    const profile = useSelector<AppState, IProfile>((state) => state.auth.user!);
    return [profile, (payload: Partial<IProfile>) => dispatch({ type: UPDATE_USER, payload })] as const;
}

export function useDevice() {
    const device = useSelector<AppState, IDevice>((state) => state.auth.device! as any);
    return [device] as const;
}

const useWakeUp = () => {
    const conversation = useActiveConversation();
    const dispatch = useDispatch<Dispatch>();
    const { clearByRef } = useNotification();
    return function wakeUp() {
        if (!conversation) {
            return;
        }
        clearByRef(conversation._id);
        dispatch(messageAction.updateSeen(conversation) as any);
    };
};
