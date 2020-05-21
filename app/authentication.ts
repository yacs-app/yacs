import type { IUser } from "./store/user/types";
import Axios from "axios";
import icon from "./assets/logo-128.png";
import random from "generate-password";
import { sleep } from "./libs/timer";

const GUEST_TOKEN_KEY = "auth:token";
const GUEST_KEY = "auth:guest";

interface IAuthResponse {
    token: string;
    user: IUser;
}
export const isSupported = () => {
    if (typeof PasswordCredential === "undefined") {
        return false;
    }
    return typeof navigator.credentials !== "undefined";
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
    if (isGuest() || !isSupported()) {
        return guestInitialize();
    }

    try {
        const cred = await getCredentials();
        if (cred) {
            const { data } = await Axios.post<IAuthResponse>("/api/login", cred);
            return data;
        } 
    } catch(err) {
    }
    return guestInitialize();
}

const guestToken = () => {
    return localStorage.getItem(GUEST_TOKEN_KEY);
}

const isGuest = () => {
    return Boolean(localStorage.getItem(GUEST_KEY));
}

let isCancelled = false;

export const cancelIfNotCompleted = () => {
    isCancelled = true;
}

const getCredentials = async () => {
    const cred = await navigator.credentials.get({
        password: true
    });
    if (!cred) {
        return;
    }
    return {
        id: cred.id,
        password: (cred as any).password
    }
}

export const signin = async (user: IUser) => {
    const credential = await getCredentials();
    if (credential) {
        try {
            await Axios.post("/api/login", credential);
            localStorage.removeItem(GUEST_KEY);
            return;
        } catch(err) {
            if (err.response?.status === 422) {
                throw new Error("Seems your account has been deleted or password has been temperd. Please remove the password from password manager in your browser to coninue to login as new account");
            }
            throw err;
        }
    }
    await updatePassword(user);
}

const updatePassword = async (user: IUser) => {
    isCancelled = false;
    const password = random.generate({
        length: 25,
        numbers: true,
        symbols: true
    });
    const pwdCredential = new PasswordCredential({
        id: user._id,
        name: user.name,
        password,
        iconURL: (new URL(icon, location.origin)).href
    });
    await navigator.credentials.store(pwdCredential)
    await sendUpdateRequest();
}

const sendUpdateRequest = async (tries = 1) => {
    if (isCancelled) {
        throw new Error("Cancelled");
        return;
    }
    if (tries > 30) {
        throw new Error("Couldn't store the credentials.");
    }
    const credential = await getCredentials();
    if (!credential) {
        await sleep(1000);
        await sendUpdateRequest(tries + 1);
        return;
    }
    await Axios.post("/api/password", {
        password: credential.password
    });
    localStorage.removeItem(GUEST_KEY);
    localStorage.removeItem(GUEST_TOKEN_KEY);
}

export const guest = async () => {
    const token = guestToken();
    localStorage.setItem(GUEST_KEY, "1");
    if (token) {
       await Axios.post("/api/login/token", { token });
    } else {
        await Axios.post("/api/logout");
    }
}
