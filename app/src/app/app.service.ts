import axios from "axios";
import { authenticate } from "src/auth/authentication";
import { subscribe } from "../service-worker-register";

import { fetchAll } from "src/conversation/conversation.service";

export const auth = await authenticate();
export const notificationSetting = await subscribe(auth.device.notification).catch(() => undefined);
export const conversations = await fetchAll({});
export async function addConnection(id: string) {
  const { data } = await axios.post(`/api/connect/${id}`);
  return data;
}
