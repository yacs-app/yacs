import axios from "axios";
import { once } from "./helpers/once";

export interface ClientConfig {
  vapidPublicKey: string;
  googleClientId?: string;
}

export const getClientConfig = once.cached(async () => {
  const { data } = await axios.get<ClientConfig>("/api/config");
  return data;
});
