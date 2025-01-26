import { createContext, useState, type ReactNode } from "react";
import { Socket } from "socket.io-client";
import { useVisibilityFn } from "@yacs/hooks";
import { UserEvent } from "@yacs/dto/events";
import { getSocket } from "../socket";
export const SocketContext = createContext<Socket>({} as any);
interface ISocketProviderProps {
  children: ReactNode;
}
export function SocketProvider({ children }: ISocketProviderProps) {
  const [socket] = useState(() => getSocket());
  useVisibilityFn((active) => {
    socket.emit(UserEvent.STATUS, { active });
  });
  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}
