enum SocketEvents {
    // Socket
    Disconnect = "disconnect",
    Connect = "connect",
    Error = "error",
    // Messages
    NewMessage = "message",
    DeleteMessage = "delete message",
    DeleteManyMessage = "remove messages",
    UpdateMessage = "update message",
    // Conversations
    DeleteConversation = "remove conversation",
    NewConversation = "conversation",
    // Users
    UpdateUser = "update user",
    UserStatus = "user status",
    // Call
    CallDisconnect = "call:disconnect",
    CallConnect = "call:connect",
    CallAnswer = "call:answer"
}

export default SocketEvents;
