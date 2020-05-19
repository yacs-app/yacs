import type { IUser } from "./store/user/types";
import Axios from "axios";
import icon from "./assets/logo-128.png";
import random from "generate-password";
import cookie from "js-cookie";
import { sleep } from "./libs/timer";
import moment from "moment";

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

export const authenticate = async (): Promise<IAuthResponse> => {
    try {
        return Axios.get<IAuthResponse>("/api/me").then(({ data }) => data);
    } catch(err) {
    }
    if (isGuest()) {
        return Axios.get<IAuthResponse>("/api/init").then(({ data }) => data);
    }
    try {
        const cred = await getCredentials();
        console.log("cred", cred);
        if (cred) {
            const { data } = await Axios.post<IAuthResponse>("/api/login", cred);
            return data;
        } 
    } catch(err) {
    }
    console.log("unknown user");
    return Axios.get<IAuthResponse>("/api/init").then(({data}) => data);
}

const guestToken = () => {
    return localStorage.getItem(GUEST_TOKEN_KEY);
}

const captureToken = () => {
    const token = cookie.get("YACSSESSION");
    if (token) {
        localStorage.setItem(GUEST_TOKEN_KEY, token!);
    }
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

export const signin = async (user: IUser) => {
    const credential = await getCredentials();
    if (credential) {
        await Axios.post("/api/login", credential);
        localStorage.removeItem(GUEST_KEY);
        return;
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

const sendUpdateRequest = async () => {
    if (isCancelled) {
        return;
    }
    const credential = await getCredentials();
    if (!credential) {
        await sleep(1000);
        await sendUpdateRequest();
        return;
    }
    await Axios.put("/api/password", {
        password: credential.password
    });
    localStorage.removeItem(GUEST_KEY);
}

export const guest = async () => {
    const token = guestToken();
    localStorage.setItem(GUEST_KEY, "1");
    if (token) {
        // cookie.set(SESSION_KEY, token, {
        //     expires: moment().add(1, "year").toDate()
        // });
    } else {
        await Axios.post("/api/logout");
    }
}
