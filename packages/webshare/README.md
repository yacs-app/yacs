# @yacs/webshare

Peer-to-peer file transfer over a PeerJS data connection. `Sender` and `Receiver` are `EventTarget`s, so they work the same in browsers and Node.

```ts
import { Sender, Receiver } from "@yacs/webshare";

const sender = new Sender(peerConfig, file, transferId);
sender.addEventListener("progress", ({ detail }) => console.log(detail.bytes, "/", detail.file.size));
sender.addEventListener("completed", () => console.log("sent"));

const receiver = new Receiver(peerConfig, transferId);
receiver.addEventListener("incoming", ({ detail }) => console.log("receiving", detail.name));
receiver.addEventListener("completed", ({ detail: file }) => receiver.download(file));
```

Either side can stop a transfer with `cancel()`; the other side receives a `cancelled` event.

To restrict who can connect, give the receiver a `metadata` provider and the sender an `authorize` check. The metadata travels with each connection attempt; connections that fail `authorize` (or make it throw) are closed before any data is sent.

```ts
const sender = new Sender(peerConfig, file, transferId, { authorize: async (metadata) => isValid(metadata) });
const receiver = new Receiver(peerConfig, transferId, { metadata: async () => ({ ticket: await fetchTicket() }) });
```

| Event                                             | Sender `detail`         | Receiver `detail`            |
| ------------------------------------------------- | ----------------------- | ---------------------------- |
| `open`                                            | peer id                 | peer id                      |
| `connected`                                       | `DataConnection`        | `DataConnection`             |
| `incoming`                                        | —                       | `IFileMeta`                  |
| `progress`                                        | `{ file: File, bytes }` | `{ file: IFileMeta, bytes }` |
| `transferrate`                                    | bytes per second        | bytes per second             |
| `completed`                                       | `File`                  | received `File`              |
| `error`                                           | `Error`                 | `Error`                      |
| `cancelled`, `close`, `disconnected`, `reconnect` | no detail               | no detail                    |

## Development

```sh
yarn test        # vitest, runs the real protocol against an in-memory PeerJS fake
yarn typecheck   # source and tests
```
