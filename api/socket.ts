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
    
    socket.on("user status", async ({active}) => {
        if (active) {
            await socket.user.connect();
        } else {
            await socket.user.disconnet();
        }
        updateOnlineStatus(socket.user, active, false);
    })
};

const handleMessage = async (socket: Socket, payload: any, ack: any) => {
    const conversation = await Conversation.findOne({ _id: payload.conversation_id, usersId: socket.user._id });
    if (!conversation) {
        return;
    }
    
    const message = await Message.model.create({
        conversationId: conversation.attributes._id,
        text: payload.text,
        userId: socket.user._id,
        parent: payload.parent
    });
    await conversation.touch();
    ack({ ...message.toObject(), isAuthor: true });
    const receiverId = conversation.attributes.usersId.find( (id) => id.toString() !== socket.user._id.toString() )!;
    const user = await User.findById(receiverId);
    io.to(receiverId).emit("message", message);
    if (!user?.isOnline) {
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

const updateOnlineStatus = async (currentUser: User, isOnline: boolean, notify: boolean = true) => {
    const users = await currentUser.getConnections();
    for(const user of users) {
        io.to(user.id).emit("update user", { _id: currentUser._id, lastSeen: user.lastSeen, isOnline});
        if (isOnline && notify) {
            sendOnlineNotification(currentUser, user);
        }
    }
}

const sendOnlineNotification = async (author: User, user: User) => {
    if (user.notification.setting.online) {
        await user.notification.send({
            title: `${author.name} is online`,
        })
    }
}