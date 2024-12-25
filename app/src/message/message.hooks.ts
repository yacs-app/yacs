import { MessageEvent } from "dto/events";
import { useSocket } from "../socket-listener";
import type { IMessage } from "./message.interface";
import { useDispatch } from "src/store/hooks";
import { Types } from "./types";

export function useMessage(conversationId: string) {
    const socket = useSocket();
    const dispatch = useDispatch();
    function send(message: IMessage) {
        return socket.send<IMessage>(MessageEvent.CREATE, message);
    }
    async function removeAll(id: string[]) {
        await socket.send(MessageEvent.DELETE_ALL, id);
        dispatch({ type: Types.REMOVE_ALL, conversationId, payload: id });
    }
    return { send, removeAll };
}
