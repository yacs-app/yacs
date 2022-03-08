import { Context as KoaContext } from "koa";
import User, { IDevice } from "./models/User";

export interface Context extends KoaContext {
    state: { user: User, device: IDevice }
}
