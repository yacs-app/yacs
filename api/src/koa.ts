import type { Request as KoaRequest } from "koa";
import type User from "./user/User";
import type { IDevice } from "./user/User";
import type { RouterContext } from "@koa/router";

interface Request extends KoaRequest {
  body?: any;
  params: Record<string, string>;
}

export interface State {
  user: User;
  device: IDevice;
}

export interface Context extends RouterContext<State> {
  request: Request;
}
