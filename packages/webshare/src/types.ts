export interface IFileMeta {
  name: string;
  size: number;
  type: string;
}

export interface TransferProgress<T> {
  file: T;
  bytes: number;
}

export interface TransferConnection {
  readonly open: boolean;
  readonly metadata: unknown;
  send(data: Uint8Array): void;
  close(): void;
  on(event: "open" | "close", listener: () => void): unknown;
  on(event: "data", listener: (data: unknown) => void): unknown;
  on(event: "error", listener: (err: Error) => void): unknown;
}

export class TransferRejected extends Error {}
