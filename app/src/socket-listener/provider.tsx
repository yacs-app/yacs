import React, { createContext, ReactNode } from "react";
import { Socket } from "socket.io-client";
import { useVisibility } from "hooks";
import { UserEvent } from "dto/lib/events";
import { getSocket } from "../socket";
export const SocketContext = createContext<Socket>({} as any);
interface ISocketProviderProps {
    children: ReactNode;
}
export function SocketProvider({ children }: ISocketProviderProps) {
    useVisibility((active) => {
        getSocket().emit(UserEvent.STATUS, { active });
    });
    return <SocketContext.Provider value={getSocket()}>{children}</SocketContext.Provider>;
}
