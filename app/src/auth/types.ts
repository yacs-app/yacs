import type { IDevice, IProfile } from "../profile/types";
import type { Action } from "redux";

export interface IAuthSession {
  user: IProfile;
  device: IDevice;
}

export enum Types {
  UPDATE_DEVICE = "@@auth/device/update",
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
  payload: IAuthSession;
}

interface ILogout {
  type: typeof LOGOUT;
}

interface IUpdateUser {
  type: typeof UPDATE_USER;
  payload: Partial<IProfile>;
}
interface IUpdateDevice {
  type: Types.UPDATE_DEVICE;
  payload: Partial<IDevice>;
}

export type IAuthAction = ILoginAction | ILogout | IUpdateUser | IUpdateDevice;
