import { useDispatch } from "react-redux";
import { useSelector } from "react-redux";
import type { AppState, Dispatch } from "src/store";
import type { INotification, NotificationState } from "../types";
import * as action from "../notification.action";

export function useNotification() {
  const notifications = useSelector<AppState, AppState["notifications"]>((x) => x.notifications);
  const dispatch = useDispatch<Dispatch>();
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
