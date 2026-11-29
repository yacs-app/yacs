import { Receiver, Sender, TransferRejected, type TransferConnection } from "@yacs/webshare";
import { PeerEvent } from "@yacs/dto/events";
import { decodeResult, encodeRequest, isRequestError, type RequestEvent, type RequestPayload, type RequestResult } from "@yacs/dto/requests";
import type { DataConnection } from "peerjs";
import { connectChannel, setTransferHandler } from "src/peer/service";
import { getSocket } from "../socket";

const REQUEST_TIMEOUT = 10000;

interface TransferMetadata {
  channel: "transfer";
  transferId: string;
  ticket: string;
}

const senders = new Map<string, Sender>();

function isTransferMetadata(metadata: unknown): metadata is TransferMetadata {
  if (typeof metadata !== "object" || metadata === null) {
    return false;
  }
  const { transferId, ticket } = metadata as Partial<TransferMetadata>;
  return typeof transferId === "string" && typeof ticket === "string";
}

async function request<E extends RequestEvent>(event: E, data: RequestPayload<E>): Promise<RequestResult<E>> {
  const response: unknown = await getSocket().timeout(REQUEST_TIMEOUT).emitWithAck(event, encodeRequest(event, data));
  if (isRequestError(response)) {
    throw new TransferRejected(String(response._error));
  }
  return decodeResult(event, response);
}

function asTransferConnection(connection: DataConnection): TransferConnection {
  return {
    get open() {
      return connection.open;
    },
    metadata: connection.metadata,
    send: (data) => void connection.send(data),
    close: () => connection.close(),
    on: (event: string, listener: (...args: never[]) => void) => connection.on(event as "data", listener as () => void),
  };
}

async function verifyTransfer(messageId: string, metadata: unknown) {
  if (!isTransferMetadata(metadata) || metadata.transferId !== messageId) {
    return null;
  }
  const receiver = await request(PeerEvent.TRANSFER_VERIFY, { messageId, ticket: metadata.ticket });
  return receiver ? `${receiver.userId}:${receiver.deviceId}` : null;
}

function offer(messageId: string) {
  request(PeerEvent.TRANSFER_OFFER, { messageId }).catch((err) => console.warn("Unable to offer transfer", err));
}

function withdraw(messageId: string) {
  senders.delete(messageId);
  request(PeerEvent.TRANSFER_WITHDRAW, { messageId }).catch(() => undefined);
}

setTransferHandler((connection) => {
  const metadata: unknown = connection.metadata;
  const sender = isTransferMetadata(metadata) ? senders.get(metadata.transferId) : undefined;
  if (!sender) {
    connection.close();
    return;
  }
  void sender.accept(asTransferConnection(connection));
});

getSocket().on("connect", () => {
  for (const messageId of senders.keys()) {
    offer(messageId);
  }
});

async function connectToSender(messageId: string) {
  const { ticket, peerId } = await request(PeerEvent.TRANSFER_TICKET, { messageId });
  if (!peerId) {
    throw new Error("Waiting for the sender to come online");
  }
  const metadata: TransferMetadata = { channel: "transfer", transferId: messageId, ticket };
  return asTransferConnection(await connectChannel(peerId, metadata));
}

export function send(id: string, file: File) {
  const sender = new Sender(file, id, { authorize: (metadata) => verifyTransfer(id, metadata) });
  senders.set(id, sender);
  sender.addEventListener("completed", () => withdraw(id));
  sender.addEventListener("cancelled", () => withdraw(id));
  offer(id);
  return sender;
}

export function receive(id: string) {
  return new Receiver(() => connectToSender(id), id);
}
