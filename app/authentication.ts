import type { IUser } from "./store/user/types";
import Axios from "axios";
import icon from "./assets/logo-128.png";
import random from "generate-password";
import cookie from "js-cookie";
import { sleep } from "./libs/timer";
import moment from "moment";

const GUEST_TOKEN_KEY = "auth:token";
const SESSION_KEY = "YACSSESSION";
interface IAuthResponse {
    token: string;
    user: IUser;
}

const token = () => cookie.get(SESSION_KEY);

const getCredentials = async () => {
    const cred = await navigator.credentials.get({
        password: true,
        mediation: "silent"
    });
    if (!cred) {
        return;
    }
    return {
        id: cred.id,
        password: (cred as any).password
    }
}

export const authenticate = async (): Promise<IAuthResponse> => {
    if (isGuest()) {
        return Axios.get<IAuthResponse>("/api/init").then(({data}) => data);
    }
    if (token()) {
        return Axios.get<IAuthResponse>("/api/init").then(({data}) => data);
    }
    try {
        const cred = await getCredentials();
        if (cred) {
            const { data } = await Axios.post<IAuthResponse>("/api/login", cred);
            return data;
        } 
    } catch(err) {
        // pass
    }
    return Axios.get<IAuthResponse>("/api/init").then(({data}) => data);
}

const guestToken = () => {
    return localStorage.getItem(GUEST_TOKEN_KEY);
}

const captureToken = () => {
    const token = cookie.get("YACSSESSION");
    localStorage.setItem(GUEST_TOKEN_KEY, token!);
}

export const isSupported = () => {
    if (typeof PasswordCredential === "undefined") {
        return false;
    }
    return typeof navigator.credentials !== "undefined";
}

const isExists = async () => {
    return navigator.credentials.get({
        password: true
    });
}

const isGuest = async () => {
    if (guestToken()) {
        return true;
    }
    return false;
}

let isCancelled = false;

export const updatePassword = async (user: IUser) => {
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
const sendUpdateRequest = async () => {
    if (isCancelled) {
        return;
    }
    const credential = await navigator.credentials.get({
        password: true
    });
    if (!credential) {
        await sleep(1000);
        await sendUpdateRequest();
        return;
    }
    captureToken();
    await Axios.put("/api/profile", {
        password: (credential as PasswordCredential).password
    });
}

export const cancelIfNotCompleted = () => {
    isCancelled = true;
}

export const signin = async (user: IUser) => {
    const credential = await getCredentials();
    if (credential) {
        await Axios.post("/api/login", credential);
        return;
    }
    await updatePassword(user);
}

export const guest = () => {
    const token = guestToken();
    if (token) {
        cookie.set(SESSION_KEY, token, {
            expires: moment().add(1, "year").toDate()
        });
    } else {
        cookie.remove(SESSION_KEY);
    }
}
