import { MessageEvent } from "dto/lib/events";
import { useSocket } from "../socket/index";
import { IMessage } from "./message.interface";

export function useMessage(conversationId: string) {
    const socket = useSocket();
    function send(message: IMessage) {
        return new Promise((resolve, reject) => {
            socket.emit(MessageEvent.CREATE, message, (response: any) => {
                if (response._error) {
                    reject(new Error(response._error));
                } else {
                    resolve(response);
                }
            });
        });
    }

    function update(id: string, data: Partial<IMessage>) {}

    function remove(id: string) {}

    return { send, update, remove };
}
