import { useDispatch, useSelector } from "src/store/hooks";
import type { INotification, NotificationState } from "../types";
import * as action from "../notification.action";

export function useNotification() {
  const notifications = useSelector((x) => x.notifications);
  const dispatch = useDispatch();
  function add(notification: NotificationState[0]) {
    dispatch(action.add(notification));
  }

  function clear() {
    dispatch(action.clear());
  }

  function remove(notification: INotification) {
    dispatch(action.remove(notification));
  }
  return { notifications, add, clear, remove };
}
