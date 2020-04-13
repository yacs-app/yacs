
import Conversation from "./models/Conversation";
import Message from "./models/Message";
import { Socket } from "socket.io";
import User from "./models/User";
import { io } from "./server";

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

const handleMessage = async (socket: any, payload: any, ack: any) => {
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
    const receiverId = conversation.attributes.usersId.find( (id) => id.toString() !== socket.user._id.toString() );
    io.to(receiverId!).emit("message", message);
};

const handleDisconnect = async (socket: Socket) => {
    await socket.user.disconnet()
    updateOnlineStatus(socket.user, false);
};

const updateOnlineStatus = async (user: User, isOnline: boolean) => {
    const connections = await user.getConnectionsId();
    for(const userId of connections) {
        io.to(userId).emit("update user", { _id: user._id, lastSeen: user.lastSeen, isOnline});
    }
}
