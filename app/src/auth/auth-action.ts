import type { Dispatch } from "redux";
import Axios from "axios";
import { LOGIN, AUTHENTICATING, UPDATE_USER } from "./types";
import type { IProfile, INotificationSetting } from "../profile/types";
import * as serviceWorker from "../service-worker-register";
import * as authentication from "./auth-service";

export function login() {
  return async (dispatch: Dispatch) => {
    dispatch({ type: AUTHENTICATING });
    const data = await authentication.authenticate();
    dispatch({ type: LOGIN, payload: { user: data.user, device: data.device } });
    serviceWorker
      .subscribe(data.device.notification)
      .then((notificationSetting) => {
        if (notificationSetting) {
          dispatch({
            type: UPDATE_USER,
            payload: { notificationSetting },
          });
        }
      })
      .catch((err) => {
        console.error("Couldn't register service worker", err);
      });
    return data.token;
  };
}

export function update(user: Partial<IProfile>) {
  return async (dispatch: Dispatch) => {
    await Axios.put<IProfile>("/api/profile", user);
    dispatch({
      type: UPDATE_USER,
      payload: user,
    });
  };
}

export function updateNotificationSetting(setting: Partial<INotificationSetting>, notificationSetting: INotificationSetting) {
  return async (dispatch: Dispatch) => {
    dispatch({
      type: UPDATE_USER,
      payload: {
        notificationSetting,
      },
    });
    await Axios.post("/api/profile/notifications/setting", setting);
  };
}
