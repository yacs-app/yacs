import User from "../../models/User";
import * as jwt from "../../libs/jwt";
import { Socket } from "socket.io";

export default () => async (socket: Socket, next: (err?: Error) => void) => {
    const payload = jwt.verify(socket.handshake.query.token! as string);
    const user = await User.findOne({ "devices._id": payload.sub });
    if (!user) {
        return next(new Error("Session token is not valid"));
    }
    const device = user.devices.id(payload.sub);
    (socket as any).user = user;
    (socket as any).device = device!;
    next();
};
