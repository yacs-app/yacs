import io from "socket.io-client";
import { auth } from "./app/app.service";

const socket = io(`?token=${auth.token}`);
export function getSocket() {
  return socket;
}
