export type Transport = "p2p" | "relay" | "server";

const transports = new Map<string, Transport>();
const listeners = new Set<() => void>();

export function getTransport(conversationId: string) {
  return transports.get(conversationId);
}

export function setTransport(conversationId: string, transport: Transport) {
  if (transports.get(conversationId) === transport) {
    return;
  }
  transports.set(conversationId, transport);
  listeners.forEach((listener) => listener());
}

export function subscribeTransport(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
