import type { Socket } from "socket.io";
import { validate } from "./auth.middleware";

export default () => async (socket: Socket, next: (err?: Error) => void) => {
    try {
        const { user, device } = await validate(socket.handshake.query.token as string);
        socket.data.user = user;
        socket.data.device = device;
        (socket as any).user = user;
        (socket as any).device = device;
        next();
    } catch (err: any) {
        next(err);
    }
};
