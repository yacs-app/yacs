import { useDispatch } from "../store/hooks";
import * as notificationAction from "../notification/notification.action";

export function useNotification() {
    const dispatch = useDispatch();
    function clearByRef(ref: string) {
        dispatch(notificationAction.clearByRef(ref) as any);
    }
    return { clearByRef };
}
