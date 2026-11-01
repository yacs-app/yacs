import { Receiver, Sender } from "@yacs/webshare";
import { PeerEvent, type IPeerIdentity, type IPeerTransferTicket } from "@yacs/dto/events";
import { peerConfig } from "../config";
import { getSocket } from "../socket";

const REQUEST_TIMEOUT = 10000;

interface TransferMetadata {
  ticket: string;
}

function isTransferMetadata(metadata: unknown): metadata is TransferMetadata {
  return typeof metadata === "object" && metadata !== null && typeof (metadata as TransferMetadata).ticket === "string";
}

async function request<T>(event: PeerEvent, data: unknown) {
  const response: unknown = await getSocket().timeout(REQUEST_TIMEOUT).emitWithAck(event, data);
  if (typeof response === "object" && response !== null && "_error" in response) {
    throw new Error(String(response._error));
  }
  return response as T;
}

async function verifyTransfer(messageId: string, metadata: unknown) {
  if (!isTransferMetadata(metadata)) {
    return false;
  }
  const receiver = await request<IPeerIdentity | null>(PeerEvent.TRANSFER_VERIFY, { messageId, ticket: metadata.ticket });
  return Boolean(receiver);
}

async function transferMetadata(messageId: string): Promise<TransferMetadata> {
  const { ticket } = await request<IPeerTransferTicket>(PeerEvent.TRANSFER_TICKET, { messageId });
  return { ticket };
}

export function send(id: string, file: File) {
  return new Sender(peerConfig, file, id, { authorize: (metadata) => verifyTransfer(id, metadata) });
}

export function receive(id: string) {
  return new Receiver(peerConfig, id, { metadata: () => transferMetadata(id) });
}
