import User from "../models/User";
import * as jwt from "../libs/jwt";
import { Socket } from "socket.io";

export default () => async (socket: any, next: (err?: Error) => void) => {
    const paylaod = jwt.verify(socket.handshake.query.token);
    socket.user = await User.findOne({_id: paylaod.sub});
    if (!socket.user) {
        return next(new Error("Invalid token"));
    }
    next();
};
