import Router from "@koa/router";
import * as userController from "./user.controller";
import type { Context } from "src/koa";
import type { ParameterizedContext } from "koa";
const app = new Router();

app.get("/:user", userController.find);



export const userRoutes = app.routes();
