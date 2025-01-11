import { type IAuthState, type IAuthAction, LOGIN, UPDATE_USER, Types } from "./types";
import { connect } from "../socket";
import { auth, notificationSetting } from "src/app/app.service";

connect(auth.token);

const defaultState: IAuthState = {
  isLoggedIn: false,
  user: { ...auth.user, notificationSetting },
  device: auth.device,
};

export default function authReducer(state: IAuthState = defaultState, action: IAuthAction): IAuthState {
  switch (action.type) {
    case LOGIN:
      return {
        ...state,
        isLoggedIn: true,
        user: action.payload.user,
        device: action.payload.device,
      };
    case UPDATE_USER:
      return {
        ...state,
        user: { ...state.user!, ...action.payload },
      };
    case Types.UPDATE_DEVICE:
      return {
        ...state,
        device: { ...state.device!, ...action.payload },
      };
    default:
      return state;
  }
}
