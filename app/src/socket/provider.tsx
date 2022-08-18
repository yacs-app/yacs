import React, { createContext, ReactNode, useMemo } from "react";
import { createClient } from "./client";
import { Socket } from "socket.io-client";

export const SocketContext = createContext<Socket>({} as any);
interface ISocketProviderProps {
    children: ReactNode;
}
export function SocketProvider({ children }: ISocketProviderProps) {
    const socket = useMemo(() => createClient(), []);
    return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}
