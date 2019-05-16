import { IAuthState, IAuthAction, LOGIN } from "./types";

const defaultState: IAuthState = {
    isLoggedIn: false,
};

export default (state: IAuthState = defaultState, action: IAuthAction): IAuthState => {
    switch (action.type) {
        case LOGIN:
            return { ...state, isLoggedIn: true, user: action.payload };
        default:
            return state;
    }
};
