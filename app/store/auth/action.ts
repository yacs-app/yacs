import { Dispatch, AnyAction, ActionCreator } from "redux";
import Axios from "axios";
import { LOGIN, AUTHENTICATING, AUTHENTICATED, ILoginAction } from "./types";
import { ThunkAction } from "redux-thunk";
import { IUser } from "../user/types";

export const login = () => async (dispatch: Dispatch) => {
    dispatch({type: AUTHENTICATING});
    const { data } = await Axios.get("/api/init");
    dispatch({type: LOGIN, user: data.user});
    return data.token;
};
