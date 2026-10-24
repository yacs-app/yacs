import { Receiver, Sender } from "@yacs/webshare";
import { peerConfig } from "../config";

export function send(id: string, file: File) {
  return new Sender(peerConfig, file, id);
}
export function receive(id: string) {
  return new Receiver(peerConfig, id);
}
