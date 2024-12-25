import type { IDevice, IProfile } from "../profile/types";
import type { Action } from "redux";

export enum Types {
    updateDevice = "@@auth/device/update",
}

export const LOGIN = "@@auth/login";
export const LOGOUT = "@@auth/logout";
export const UPDATE_USER = "@@auth/user/update";
export const AUTHENTICATING = "@@auth/authenticating";
export const AUTHENTICATED = "@@auth/authenticated";

export interface IAuthState {
    isLoggedIn: boolean;
    user?: IProfile;
    device?: IDevice;
}

export interface ILoginAction extends Action {
    type: typeof LOGIN;
    payload: { user: IProfile; device: IDevice };
}

interface ILogout {
    type: typeof LOGOUT;
}

interface IUpdateUser {
    type: typeof UPDATE_USER;
    payload: Partial<IProfile>;
}
interface IUpdateDevice {
    type: Types.updateDevice;
    payload: Partial<IDevice>;
}

export type IAuthAction = ILoginAction | ILogout | IUpdateUser | IUpdateDevice;
