import { Context as KoaContext, Request as KoaRequest } from "koa";
import User, { IDevice } from "./modules/user/User";
interface Request extends KoaRequest {
    body?: any;
}
export interface Context extends KoaContext {
    state: { user: User; device: IDevice };
    request: Request;
}
