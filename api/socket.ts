import Conversation from "./models/Conversation";
import Message from "./models/Message";
import { Socket } from "socket.io";
import User from "./models/User";

let io: any = null;
export default (sockio: any) => {
    io = sockio;
    io.on("connect", handleConnect);
};

const handleConnect = async (socket: Socket) => {
    socket.join(socket.user._id);
    socket.user.attributes.lastSeen = new Date();
    socket.user.attributes.isOnline = true;
    await socket.user.attributes.save();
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
    io.to(receiverId).emit("message", message);
};

const handleDisconnect = async (socket: Socket) => {
    socket.user.attributes.isOnline = false;
    socket.user.attributes.lastSeen = new Date();
    await socket.user.attributes.save();
    updateOnlineStatus(socket.user, false);
};


const updateOnlineStatus = async (user: User, isOnline: boolean) => {
    const conversations = await Conversation.find({ usersId: user._id }, 'usersId');
    const userId = user._id.toString();
    conversations.forEach(conversation => {
        conversation.attributes.usersId.forEach(u => {
            if (u.toString() !== userId) {
                io.to(u).emit("online status", {_id: userId, isOnline});
            }
        })
    });
}
