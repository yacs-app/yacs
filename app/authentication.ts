declare var gapi: any;

import type { IUser } from "./store/user/types";
import Axios from "axios";
import scriptLoader from "./libs/script-loader";

const GUEST_TOKEN_KEY = "auth:token";
const GUEST_KEY = "auth:guest";

let isInit = false;
const initialize = async () => {
    if (isInit) {
        return Promise.resolve(gapi);
    }
    isInit = true;
    await scriptLoader("https://apis.google.com/js/api.js");
    await new Promise((resolve, reject) => {
        gapi.load("client", () => resolve());
    });
    await gapi.client.init({
        clientId: "70305303197-d52h7ku520p521qdamm58n43nv0kilrr.apps.googleusercontent.com",
        scope: "email"
    });
    return gapi;
}


interface IAuthResponse {
    token: string;
    user: IUser;
}

export const isSupported = () => {
    return true;
}

const guestInitialize = async () => {
    const { data } = await Axios.get<IAuthResponse>("/api/init");
    localStorage.setItem(GUEST_TOKEN_KEY, data.token);
    return data;
}

export const authenticate = async (): Promise<IAuthResponse> => {
    try {
        return await Axios.get<IAuthResponse>("/api/me").then(({ data }) => data);
    } catch(err) {
        if (err.response?.status !== 401) {
            throw err;
        }
    }
    return guestInitialize();
}

export async function signin(user: IUser) {
    const gapi = await initialize();
    const googleAuth = gapi.auth2.getAuthInstance()
    const googleUser = await googleAuth.signIn();
    const response = googleUser.getAuthResponse();
    const { data } = await Axios.post("/api/login/google", { token: response.id_token });
    if (user._id === data.user._id) {
        localStorage.removeItem(GUEST_TOKEN_KEY);
    }
    return data;
}

const guestToken = () => {
    return localStorage.getItem(GUEST_TOKEN_KEY);
}

export const guest = async () => {
    const token = guestToken();
    if (token) {
       await Axios.post("/api/login/token", { token });
    } else {
        await Axios.post("/api/logout");
    }
}
