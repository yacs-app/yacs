import axios, { AxiosError } from "axios";
import { SessionSchema } from "@yacs/dto/proto/profile";
import type { IDevice, IProfile } from "../profile/types";
import { clearSessionCache } from "src/app/session-cache";
import { request } from "src/helpers/request";
import { sessionSchemaToAuth } from "src/user/schema-converter";

const GUEST_TOKEN_KEY = "auth:token";

export interface IAuthResponse {
  token: string;
  device: IDevice;
  user: IProfile;
}

async function fetchSession(url: string) {
  const [session] = await request.get(url, SessionSchema);
  return sessionSchemaToAuth(session);
}

async function guestInitialize() {
  const auth = await fetchSession("/api/init");
  localStorage.setItem(GUEST_TOKEN_KEY, auth.token);
  return auth;
}

export async function authenticate(): Promise<IAuthResponse> {
  try {
    return await fetchSession("/api/me");
  } catch (err) {
    if (err instanceof AxiosError && err.response?.status === 401) {
      return guestInitialize();
    }
    throw err;
  }
}

export async function signInWithGoogleUser(credential: string) {
  clearSessionCache();
  const [session] = await request(SessionSchema, { url: "/api/login/google", method: "POST", data: { token: credential } });
  return sessionSchemaToAuth(session);
}

function guestToken() {
  return localStorage.getItem(GUEST_TOKEN_KEY);
}

export async function guest() {
  clearSessionCache();
  await axios.post("/api/logout").catch((err) => console.error(err));
  const token = guestToken();
  if (token) {
    await axios.post("/api/login/token", { token }).catch((err) => console.error(err));
  }
}
