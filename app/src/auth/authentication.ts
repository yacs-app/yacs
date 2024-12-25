import * as config from "../config";
import Axios from "axios";
import type { IDevice, IProfile } from "../profile/types";
import moment from "moment";

declare let gapi: any;

const GUEST_TOKEN_KEY = "auth:token";

let isInit = false;
const initialize = async () => {
    if (isInit) {
        return Promise.resolve(gapi);
    }
    isInit = true;

    await new Promise<void>((resolve) => {
        gapi.load("client", () => resolve());
    });
    await gapi.client.init({
        clientId: config.google.clientId,
        scope: "email",
    });
    return gapi;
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

function transformDiscover(discover: IProfile["discover"]): IProfile["discover"] {
    if (!discover) {
        return { enabled: false, updatedAt: moment().subtract(1, "month").toDate() };
    }
    discover.updatedAt = new Date(discover.updatedAt);
    return discover;
}

function transformAuth(response: IAuthResponse) {
    response.user.discover = transformDiscover(response.user.discover);
    return response;
}

export const authenticate = async (): Promise<IAuthResponse> => {
    try {
        const { data } = await Axios.get<IAuthResponse>("/api/me");
        return transformAuth(data);
    } catch (err: any) {
        if (err.response?.status !== 401) {
            throw err;
        }
    }

    // const saved = await tryWithSavedCredential();
    // if (saved) {
    //     return saved;
    // }
    return transformAuth(await guestInitialize());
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

// seems unused!
export const tryWithSavedCredential = async () => {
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

export const signInWithGoogleUser = async (token: string) => {
    const { data } = await Axios.post<IAuthResponse>("/api/login/google", { token });
    return data;
};

export async function signin(user: IProfile) {
    const gapi_ = await initialize();
    const googleAuth = gapi_.auth2.getAuthInstance();
    const googleUser = await googleAuth.signIn();
    const data = await signInWithGoogleUser(googleUser);
    await saveCredential({ id: data.user.email!, name: data.user.name });
    if (user._id === data.user._id) {
        localStorage.removeItem(GUEST_TOKEN_KEY);
    }
    return data;
}

const guestToken = () => localStorage.getItem(GUEST_TOKEN_KEY);

export const guest = async () => {
    await preventSilentAccess();
    await Axios.post("/api/logout").catch((err) => console.error(err));
    const token = guestToken();
    if (token) {
        await Axios.post("/api/login/token", { token }).catch((err) => console.error(err));
    }
};

async function preventSilentAccess() {
    try {
        return await navigator.credentials.preventSilentAccess();
    } catch (err) {
        return false;
    }
}
