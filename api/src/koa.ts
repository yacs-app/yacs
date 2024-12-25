import type { DefaultContext, DefaultState, Request as KoaRequest, ParameterizedContext } from "koa";
import type User from "./user/User";
import type { IDevice } from "./user/User";
import type Router from "@koa/router";

interface Request extends KoaRequest {
    body?: any;
}
export interface Context
    extends ParameterizedContext<
        DefaultState,
        DefaultContext & Router.RouterParamContext<DefaultState, DefaultContext>,
        unknown
    > {
    state: { user: User; device: IDevice };
    request: Request;
}
