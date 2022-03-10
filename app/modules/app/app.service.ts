import { authenticate } from "../../authentication";
import { subscribe } from "../../service-worker-register";
import { connect } from "../../socket";
import { fetchAll } from "../conversation/conversation.service";

export async function fetchInitialResources() {
    const auth = await authenticate();
    const notificationSetting = await subscribe(auth.device.notification).catch(() => null);
    const conversations = await fetchAll({});
    connect(auth.token);
    return [auth, notificationSetting, conversations] as const;
}
