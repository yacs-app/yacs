import { getClientConfig } from "../client-config";
import Axios, { AxiosError } from "axios";
import type { IDevice, IProfile } from "../profile/types";
import { subMonths } from "date-fns";

const GUEST_TOKEN_KEY = "auth:token";

let isInit = false;
async function initialize() {
  if (isInit) {
    return Promise.resolve(gapi);
  }
  isInit = true;

  await new Promise<void>((resolve) => {
    gapi.load("client", () => resolve());
  });
  const { googleClientId } = await getClientConfig();
  await gapi.client.init({
    clientId: googleClientId,
    scope: "email",
  });
  return gapi;
}

interface IAuthResponse {
  token: string;
  device: IDevice;
  user: IProfile;
}

export function isSupported() {
  return true;
}

async function guestInitialize() {
  const { data } = await Axios.get<IAuthResponse>("/api/init");
  localStorage.setItem(GUEST_TOKEN_KEY, data.token);
  return data;
}

function transformDiscover(discover: IProfile["discover"]): IProfile["discover"] {
  if (!discover) {
    return { enabled: false, updatedAt: subMonths(new Date(), 1) };
  }
  discover.updatedAt = new Date(discover.updatedAt);
  return discover;
}

function transformAuth(response: IAuthResponse) {
  response.user.discover = transformDiscover(response.user.discover);
  return response;
}

export async function authenticate(): Promise<IAuthResponse> {
  try {
    const { data } = await Axios.get<IAuthResponse>("/api/me");
    return transformAuth(data);
  } catch (err) {
    if (err instanceof AxiosError && err.response?.status === 401) {
      return transformAuth(await guestInitialize());
    }
    throw err;
  }

  // const saved = await tryWithSavedCredential();
  // if (saved) {
  //     return saved;
  // }
}

interface SavedCredential {
  id: string;
  name: string;
}

async function saveCredential({ id, name }: SavedCredential) {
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
}

// seems unused!
export async function tryWithSavedCredential() {
  try {
    const cred = await navigator.credentials.get({ federated: { providers: ["https://accounts.google.com"] } });
    if (!cred) {
      return false;
    }
    await initialize();
    const auth2 = gapi.auth2.getAuthInstance();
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
}

export async function signInWithGoogleUser(token: gapi.auth2.GoogleUser | string) {
  const { data } = await Axios.post<IAuthResponse>("/api/login/google", { token });
  return data;
}

export async function signin(user: IProfile) {
  await initialize();
  const googleAuth = gapi.auth2.getAuthInstance();
  const googleUser = await googleAuth.signIn();
  const data = await signInWithGoogleUser(googleUser);
  await saveCredential({ id: data.user.email!, name: data.user.name });
  if (user._id === data.user._id) {
    localStorage.removeItem(GUEST_TOKEN_KEY);
  }
  return data;
}

function guestToken() {
  return localStorage.getItem(GUEST_TOKEN_KEY);
}

export async function guest() {
  await preventSilentAccess();
  await Axios.post("/api/logout").catch((err) => console.error(err));
  const token = guestToken();
  if (token) {
    await Axios.post("/api/login/token", { token }).catch((err) => console.error(err));
  }
}

async function preventSilentAccess() {
  try {
    return await navigator.credentials.preventSilentAccess();
  } catch (err) {
    return false;
  }
}
