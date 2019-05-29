import Conversation from "./models/Conversation";
import Message from "./models/Message";
import { Socket } from "socket.io";

let io: any = null;
export default (sockio: any) => {
    io = sockio;
    io.on("connect", handleConnect);
};

const handleConnect = async (socket: any) => {
    socket.join(socket.user._id);
    socket.user.lastSeen = new Date();
    socket.user.isOnline = true;
    await socket.user.save();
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
    const message = await Message.create({
        conversationId: conversation._id,
        text: payload.text,
        userId: socket.user._id
    });
    ack({ ...message.toObject(), isAuthor: true });
    const receiverId = conversation.usersId.find( (id) => id.toString() !== socket.user._id.toString() );
    io.to(receiverId).emit("message", message);
};

const handleDisconnect = async (socket: any) => {
    socket.user.isOnline = false;
    socket.user.lastSeen = new Date();
    await socket.user.save();
};
