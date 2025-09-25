import io, { Socket } from "socket.io-client";
import { auth } from "./app/app.service";

let socket: Socket | null = null;

// Optimized socket connection with better configuration
export function getSocket(): Socket {
  if (!socket || socket.disconnected) {
    socket = io({
      query: { token: auth.token },
      // Performance optimizations
      transports: ["websocket", "polling"], // Prefer WebSocket
      upgrade: true,
      rememberUpgrade: true,
      // Connection timeout optimizations
      timeout: 5000,
      // Reduce polling frequency when using fallback
      forceNew: false,
      // Optimize for mobile connections
      autoConnect: true,
      // Reconnection configuration
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
    });

    // Connection management listeners
    socket.on("connect", () => {
      console.log("Socket connected with ID:", socket!.id);
    });

    socket.on("disconnect", (reason) => {
      console.log("Socket disconnected:", reason);
    });

    socket.on("connect_error", (error) => {
      console.warn("Socket connection error:", error.message);
    });

    // Heartbeat mechanism for connection health
    socket.on("ping", () => {
      socket!.emit("pong");
    });
  }

  return socket;
}

// Cleanup function for memory management
export function closeSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
