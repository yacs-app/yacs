import Debug from "debug";
import Conversation from "./models/Conversation";
import Message from "./models/Message";
import { Socket } from "socket.io";
import User from "./models/User";
import { io } from "./server";
const debug = Debug("app:socket");

export default () => {
    io.on("connect", handleConnect);
};

const handleConnect = async (socket: Socket) => {
    socket.join(socket.user._id);
    await socket.user.connect();
    updateOnlineStatus(socket.user, true);
    socket.on("disconnect", () => {
        console.log("Disconnecting user");
        handleDisconnect(socket);
    });
    socket.on("message", (message: any, ack: any) => {
        handleMessage(socket, message, ack);
    });
};

const handleMessage = async (socket: Socket, payload: any, ack: any) => {
    const conversation = await Conversation.findOne({ _id: payload.conversation_id, usersId: socket.user._id });
    if (!conversation) {
        return;
    }
    const message = await Message.model.create({
        conversationId: conversation.attributes._id,
        text: payload.text,
        userId: socket.user._id
    });
    ack({ ...message.toObject(), isAuthor: true });
    const receiverId = conversation.attributes.usersId.find( (id) => id.toString() !== socket.user._id.toString() )!;
    const user = await User.findById(receiverId);
    if (user?.isOnline) {
        io.to(receiverId).emit("message", message);
    } else {
        if (user?.notification.setting.message) {
            await user?.notification.send({
                title: `${socket.user.name}`,
                body: message.text,
                data: { uri: `/${message.conversationId}` }
            });
            debug("Notification sent to %s", user?.name);
        }
    }
};

const handleDisconnect = async (socket: Socket) => {
    await socket.user.disconnet()
    updateOnlineStatus(socket.user, false);
};

const updateOnlineStatus = async (currentUser: User, isOnline: boolean) => {
    const users = await currentUser.getConnections();
    for(const user of users) {
        if(user.isOnline) {
            io.to(user.id).emit("update user", { _id: currentUser._id, lastSeen: user.lastSeen, isOnline});
        } else {
            if (isOnline && user.notification.setting.online) {
                user.notification.send({
                    title: `${currentUser.name} is online`,
                    body: `Seems you were expecting him, here ${currentUser.name}`,
                }).then(() => {
                    debug("Notification sent to %s", user.name);
                });
            }
        }
    }
}
