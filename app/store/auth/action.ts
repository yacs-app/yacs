import { Dispatch, AnyAction, ActionCreator } from "redux";
import Axios from "axios";
import { LOGIN, AUTHENTICATING, AUTHENTICATED, ILoginAction, UPDATE_USER } from "./types";
import { ThunkAction } from "redux-thunk";
import { IUser } from "../user/types";
import * as serviceWorker from "../../service-worker-register";

export const login = () => async (dispatch: Dispatch) => {
    dispatch({type: AUTHENTICATING});
    const { data } = await Axios.get<{user: IUser, token: string}>("/api/init");
    dispatch({type: LOGIN, payload: data.user});
    serviceWorker.register(data.user.notificationSetting?.subscription);
    return data.token;
};

export const update = (user: Partial<IUser>) => async(dispatch: Dispatch) => {
    await Axios.put<IUser>("/api/profile", user);
    dispatch({
        type: UPDATE_USER,
        payload: user
    });
}