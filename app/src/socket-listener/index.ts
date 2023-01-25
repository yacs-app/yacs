import { useContext, useEffect } from "react";
import { SocketContext, SocketProvider } from "./provider";
export function useSocket() {
    const socket = useContext(SocketContext);
    function send<T = unknown>(evt: string, data: unknown): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            socket.timeout(5000).emit(evt, data, (response: T | Error, err: Error) => {
                if (response instanceof Error) {
                    return reject(response);
                }
                if (err) {
                    const error = new Error(err.message);
                    error.name = err.name;
                    return reject(error);
                }
                resolve(response);
            });
        });
    }
    return { socket, send };
}

export function useSocketEvent<T = unknown>(event: string, callback: (payload: T) => void) {
    const { socket } = useSocket();
    useEffect(() => {
        const fn = callback;
        socket.on(event, fn);
        return () => {
            socket.off(event, fn);
        };
    }, [socket]);
}

export { SocketProvider };
