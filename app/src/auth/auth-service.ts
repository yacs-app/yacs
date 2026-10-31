import Axios, { AxiosError } from "axios";
import type { IDevice, IProfile } from "../profile/types";
import { subMonths } from "date-fns";
import { clearSessionCache } from "src/app/session-cache";

const GUEST_TOKEN_KEY = "auth:token";

export interface IAuthResponse {
  token: string;
  device: IDevice;
  user: IProfile;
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
}

export async function signInWithGoogleUser(credential: string) {
  clearSessionCache();
  const { data } = await Axios.post<IAuthResponse>("/api/login/google", { token: credential });
  return data;
}

function guestToken() {
  return localStorage.getItem(GUEST_TOKEN_KEY);
}

export async function guest() {
  clearSessionCache();
  await Axios.post("/api/logout").catch((err) => console.error(err));
  const token = guestToken();
  if (token) {
    await Axios.post("/api/login/token", { token }).catch((err) => console.error(err));
  }
}
