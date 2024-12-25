import type { Dispatch } from "redux";
import Axios from "axios";
import { LOGIN, AUTHENTICATING, UPDATE_USER } from "./types";
import type { IProfile, INotificationSetting } from "../profile/types";
import * as serviceWorker from "../service-worker-register";
import * as authentication from "./authentication";

export const login = () => async (dispatch: Dispatch) => {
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
            // eslint-disable-next-line no-console
            console.error("Couldn't register service worker", err);
        });
    return data.token;
};

export const update = (user: Partial<IProfile>) => async (dispatch: Dispatch) => {
    await Axios.put<IProfile>("/api/profile", user);
    dispatch({
        type: UPDATE_USER,
        payload: user,
    });
};

export const updateNotificationSetting =
    (setting: Partial<INotificationSetting>, notificationSetting: INotificationSetting) => async (dispatch: Dispatch) => {
        dispatch({
            type: UPDATE_USER,
            payload: {
                notificationSetting,
            },
        });
        await Axios.post("/api/profile/notifications/setting", setting);
    };
