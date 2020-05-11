import { IAuthState, IAuthAction, LOGIN, UPDATE_USER } from "./types";

const defaultState: IAuthState = {
    isLoggedIn: false,
};

export default (state: IAuthState = defaultState, action: IAuthAction): IAuthState => {
    switch (action.type) {
        case LOGIN:
            return { ...state, isLoggedIn: true, user: action.payload };
        case UPDATE_USER:
            console.log("updating user", action.payload);
            return {
                ...state,
                user: {...state.user!, ...action.payload}
            }
        default:
            return state;
    }
};
