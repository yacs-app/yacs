import User from "../models/User";
import * as jwt from "../libs/jwt";

export default () => async (socket: any, next: (err?: Error) => void) => {
    const payload = jwt.verify(socket.handshake.query.token);
    socket.user = await User.findById(payload.sub);
    if (!socket.user) {
        return next(new Error("Session token is not valid"));
    }
    next();
};
