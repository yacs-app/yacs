import type { Context as KoaContext, Request as KoaRequest } from "koa";
import type User from "./user/User";
import type { IDevice } from "./user/User";
interface Request extends KoaRequest {
    body?: any;
}
export interface Context extends KoaContext {
    state: { user: User; device: IDevice };
    request: Request;
}
