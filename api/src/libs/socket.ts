import { Socket as BaseSocket } from "socket.io";
import { ResponseError } from "../error";
import User from "../modules/user/user.model";
export interface Socket extends BaseSocket {
    user: User;
    device: User["devices"][0];
}
export type Ack = (data: unknown) => void;
export type Callback<T = unknown> = (socket: Socket, data: T, ack?: Ack) => Promise<unknown> | unknown;

export class SocketListener {
    constructor(private readonly socket: Socket) {}

    on<T>(evt: string, callback: Callback<T>) {
        this.socket.on(evt, this.handle.bind(this, callback));
        return this;
    }

    private async handle(callback: Callback<any>, payload: any, ack?: Ack) {
        try {
            const data = await callback(this.socket, payload, ack);
            if (ack && typeof data !== "undefined") {
                ack(data);
            }
        } catch (err) {
            ack?.(this.formatError(err));
        }
    }

    formatError(err: unknown) {
        if (err instanceof ResponseError) {
            return { _error: err.message, ...err.body, code: err.statusCode };
        }
        if (err instanceof Error) {
            console.error(err);
            return { _error: err.message };
        }
        console.error(err);
        return { _error: "Something went wrong" };
    }
}
