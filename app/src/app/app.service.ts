import { authenticate } from "../auth/authentication";
import { subscribe } from "../service-worker-register";
import { connect } from "../socket";
import { fetchAll } from "../conversation/conversation.service";
import axios from "axios";

export async function fetchInitialResources() {
    const auth = await authenticate();
    const notificationSetting = await subscribe(auth.device.notification).catch(() => null);
    const conversations = await fetchAll({});
    connect(auth.token);
    return [auth, notificationSetting, conversations] as const;
}

export async function addConnection(id: string) {
    const { data } = await axios.post(`/api/connect/${id}`);
    return data;
}
