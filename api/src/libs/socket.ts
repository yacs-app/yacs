import type { Socket } from "socket.io";
import {
  decodeRequest,
  encodeResult,
  type DecodedRequest,
  type RequestEvent,
  type RequestPayload,
  type RequestResult,
} from "@yacs/dto/requests";
import { ResponseError } from "../error";
import type { User } from "../user/user-model";
import { ok } from "assert";
import { createLogger } from "./logger";

const logger = createLogger("socket/handler");

export type Ack<T = unknown> = (data: T, err?: Error) => void;
export interface SocketContext<T = unknown> {
  socket: Socket;
  data: T;
  user: User;
  request: Socket["request"];
  device: User["devices"][0];
}

/** A handler's return value (if any) is sent back as the socket ack. */
export type Callback<T = unknown, U = unknown> = (ctx: SocketContext<T>) => U | Promise<U>;

/**
 * Events in the shared request contract must accept its payload and ack with its
 * result; any other event takes a free-form handler.
 */
export type HandlerFor<E extends string> = E extends RequestEvent
  ? Callback<RequestPayload<E>, RequestResult<E>>
  : // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Callback<any, unknown>;

export class SocketListener {
  user: User;
  device: SocketContext["device"];

  constructor(private readonly socket: Socket) {
    this.user = socket.data.user;
    this.device = socket.data.device;
  }

  on<E extends string>(evt: E, callback: HandlerFor<E>) {
    this.socket.on(evt as string, this.handle.bind(this, evt, callback as Callback<unknown>));
    return this;
  }

  private async handle(event: string, callback: Callback<unknown>, data: unknown, ack?: Ack) {
    try {
      // Protobuf requests are decoded here and answered in protobuf; JSON ones stay JSON.
      let request: DecodedRequest;
      try {
        request = decodeRequest(event, data);
      } catch {
        throw new ResponseError("Invalid request");
      }
      const returned = await callback({
        socket: this.socket,
        data: request.payload,
        user: this.socket.data.user,
        device: this.socket.data.device,
        request: this.socket.request,
      });
      if (ack && typeof returned !== "undefined") {
        ack(encodeResult(event, returned, request.binary));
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
