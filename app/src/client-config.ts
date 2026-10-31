import Axios from "axios";

export interface ClientConfig {
  vapidPublicKey: string;
  googleClientId: string;
}

let pending: Promise<ClientConfig> | undefined;

export function getClientConfig() {
  pending ??= Axios.get<ClientConfig>("/api/config")
    .then(({ data }) => data)
    .catch((err) => {
      pending = undefined;
      throw err;
    });
  return pending;
}
