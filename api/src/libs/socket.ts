import type { Socket } from "socket.io";
import { ResponseError } from "../error";
import type { User } from "../user/user-model";
import { ok } from "assert";
import { createLogger } from "./logger";

const logger = createLogger("socket/handler");

export type Ack<T = unknown> = (data: T, err?: Error) => void;
export interface SocketContext<T = unknown, U = unknown> {
  socket: Socket;
  data: T;
  user: User;
  request: Socket["request"];
  device: User["devices"][0];
  ack?: Ack<U>;
}

export type Callback<T = unknown, U = unknown> = (ctx: SocketContext<T, U>) => Awaited<U>;

export class SocketListener {
  user: User;
  device: SocketContext["device"];

  constructor(private readonly socket: Socket) {
    this.user = socket.data.user;
    this.device = socket.data.device;
  }

  on<T, U>(evt: string, callback: Callback<T, U>) {
    this.socket.on(evt, this.handle.bind(this, callback));
    return this;
  }

  private async handle(callback: Callback<any>, data: unknown, ack?: Ack) {
    try {
      const returned = await callback({
        socket: this.socket,
        data,
        user: this.socket.data.user,
        device: this.socket.data.device,
        request: this.socket.request,
        ack,
      });
      if (ack && typeof returned !== "undefined") {
        ack(returned);
      }
    } catch (err) {
      ok(err instanceof Error);
      ack?.(this.formatError(err), { name: err.name, message: err.message });
    }
  }

  formatError(err: unknown) {
    if (err instanceof ResponseError) {
      return { _error: err.message, ...err.body, code: err.statusCode };
    }
    if (err instanceof Error) {
      logger.error("Socket error occurred %s traces: %s", err.message, err.stack);
      return { _error: err.message };
    }
    logger.error("Unknown socket error %o", err as Error);
    return { _error: { message: "Something went wrong" } };
  }
}
