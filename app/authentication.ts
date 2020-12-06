import type { IDevice, IUser } from "./store/user/types";
import Axios from "axios";
import scriptLoader from "./libs/script-loader";

declare let gapi: any;

const GUEST_TOKEN_KEY = "auth:token";

let isInit = false;
const initialize = async () => {
    if (isInit) {
        return Promise.resolve(gapi);
    }
    isInit = true;
    await scriptLoader("https://apis.google.com/js/api.js");
    await new Promise<void>((resolve, reject) => {
        gapi.load("client", () => resolve());
    });
    await gapi.client.init({
        clientId: "70305303197-d52h7ku520p521qdamm58n43nv0kilrr.apps.googleusercontent.com",
        scope: "email"
    });
    return gapi;
};

interface IAuthResponse {
    token: string;
    device: IDevice;
    user: IUser;
}

export const isSupported = () => true;

const guestInitialize = async () => {
    const { data } = await Axios.get<IAuthResponse>("/api/init");
    localStorage.setItem(GUEST_TOKEN_KEY, data.token);
    return data;
};

export const authenticate = async (): Promise<IAuthResponse> => {
    try {
        const { data } = await Axios.get<IAuthResponse>("/api/me");
        return data;
    } catch (err) {
        if (err.response?.status !== 401) {
            throw err;
        }
    }
    return guestInitialize();
};

export async function signin(user: IUser) {
    const gapi_ = await initialize();
    const googleAuth = gapi_.auth2.getAuthInstance();
    const googleUser = await googleAuth.signIn();
    const response = googleUser.getAuthResponse();
    const { data } = await Axios.post("/api/login/google", { token: response.id_token });
    if (user._id === data.user._id) {
        localStorage.removeItem(GUEST_TOKEN_KEY);
    }
    return data;
}

const guestToken = () => localStorage.getItem(GUEST_TOKEN_KEY);

export const guest = async () => {
    const token = guestToken();
    if (token) {
        await Axios.post("/api/login/token", { token });
    } else {
        await Axios.post("/api/logout");
    }
};
