import { Context as KoaContext } from "koa";
import User, { IDevice } from "./modules/user/User";

export interface Context extends KoaContext {
    state: { user: User; device: IDevice };
}
