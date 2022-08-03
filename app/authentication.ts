/* eslint-disable no-undef */
import * as config from "./config";
import Axios from "axios";
import scriptLoader from "./libs/script-loader";
import { IDevice, IProfile } from "./store/profile/types";

const GUEST_TOKEN_KEY = "auth:token";

const initialize = async () => {
    await scriptLoader("https://accounts.google.com/gsi/client");
    return new Promise((resolve) => {
        google.accounts.id.initialize({
            client_id: config.google.clientId!,
            callback: resolve,
            auto_select: false,
        });
        google.accounts.id.prompt();
    });
};

interface IAuthResponse {
    token: string;
    device: IDevice;
    user: IProfile;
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
    } catch (err: any) {
        if (err.response?.status !== 401) {
            throw err;
        }
    }

    const saved = await tryWithSavedCredential();
    if (saved) {
        return saved;
    }
    return guestInitialize();
};

const saveCredential = async ({ id, name }: { name: string; id: string }) => {
    try {
        const cred = await navigator.credentials.create({
            federated: {
                id,
                name,
                provider: "https://accounts.google.com",
            },
        });
        if (!cred) {
            return false;
        }
        await navigator.credentials.store(cred);
        return true;
    } catch (err) {
        return false;
    }
};

const tryWithSavedCredential = async () => {
    try {
        const cred = await navigator.credentials.get({ federated: { providers: ["https://accounts.google.com"] } });
        if (!cred) {
            return false;
        }
        const gapi_ = await initialize();
        const auth2 = gapi_.auth2.getAuthInstance();
        if (!auth2.isSignedIn.get()) {
            return false;
        }
        const googleUser = auth2.currentUser.get();
        const email = googleUser.getBasicProfile().getEmail();

        if (email !== cred.id) {
            return false;
        }

        return signInWithGoogleUser(googleUser);
    } catch (err) {
        return false;
    }
};

const signInWithGoogleUser = async (token: string) => {
    const { data } = await Axios.post<IAuthResponse>("/api/login/google", { token });
    return data;
};

export async function signin(user: IProfile) {
    const response: any = await initialize();
    const data = await signInWithGoogleUser(response.credential);
    return data;
}

const guestToken = () => localStorage.getItem(GUEST_TOKEN_KEY);

export const guest = async () => {
    // await preventSilentAccess();
    await Axios.post("/api/logout").catch((err) => console.error(err));
    const token = guestToken();
    if (token) {
        await Axios.post("/api/login/token", { token }).catch((err) => console.error(err));
    }
};

// async function preventSilentAccess() {
//     try {
//         return await navigator.credentials.preventSilentAccess();
//     } catch (err) {
//         return false;
//     }
// }
