import { useContext, useEffect } from "react";
import { SocketContext, SocketProvider } from "./provider";
export function useSocket() {
    return useContext(SocketContext);
}

export function useSocketEvent<T = unknown>(event: string, callback: (payload: T) => void) {
    const socket = useSocket();
    useEffect(() => {
        const fn = callback;
        socket.on(event, fn);
        return () => {
            socket.off(event, fn);
        };
    }, [socket]);
}

export { SocketProvider };
