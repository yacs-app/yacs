# @yacs/webshare

Resumable peer-to-peer file transfer over any reliable binary data channel. The package never creates a peer: the host app owns one PeerJS peer and hands connections in, so transfers share it with messaging and calls. `Sender` and `Receiver` are `EventTarget`s, so they work the same in browsers and Node.

```ts
import { Sender, Receiver, TransferRejected } from "@yacs/webshare";

const sender = new Sender(file, transferId, { authorize: async (metadata) => isValid(metadata) });
peer.on("connection", (connection) => sender.accept(connection));

const receiver = new Receiver(async () => {
  const target = await lookupSender(transferId);
  if (!target) throw new TransferRejected("Invalid transfer");
  return openConnection(target);
}, transferId);
receiver.addEventListener("completed", ({ detail: file }) => receiver.download(file));
```

Frames are `yacs.v1.TransferFrame` protobuf messages (`packages/dto/proto/v1/transfer.proto`). The receiver requests blocks of 64 indexed 16 kB chunks and ignores anything out of order, so a dropped or stalled connection resumes from the next missing chunk instead of restarting.

The receiver reconnects with backoff (`retryDelays`) when the connection drops, when `connect()` throws, or when no frame arrives within `stallTimeout`. It gives up after `giveUpAfter` without progress. Throwing `TransferRejected` from `connect()` cancels at once without retrying.

| Event          | Sender `detail`         | Receiver `detail`            |
| -------------- | ----------------------- | ---------------------------- |
| `connected`    | connection              | connection                   |
| `incoming`     | —                       | `IFileMeta`                  |
| `progress`     | `{ file: File, bytes }` | `{ file: IFileMeta, bytes }` |
| `transferrate` | bytes per second        | bytes per second             |
| `completed`    | `File`                  | received `File`              |
| `error`        | `Error`                 | `Error`                      |
| `disconnected` | no detail               | no detail                    |
| `reconnect`    | —                       | no detail                    |
| `cancelled`    | no detail               | no detail                    |

## Development

```sh
yarn test        # vitest, runs the protocol over an in-memory connection pair
yarn typecheck   # source and tests
```
