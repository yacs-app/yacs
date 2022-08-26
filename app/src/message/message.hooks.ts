import { MessageEvent } from "dto/lib/events";
import { useSocket } from "../socket-listener";
import { IMessage } from "./message.interface";

export function useMessage(conversationId: string) {
    const socket = useSocket();
    function send(message: IMessage) {
        return socket.send(MessageEvent.CREATE, message);
    }

    function update(id: string, data: Partial<IMessage>) {}

    function remove(id: string) {}

    return { send, update, remove };
}
