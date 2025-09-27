import Router from "@koa/router";
import * as userController from "./user-handler";
const app = new Router();

app.get("/:user", userController.find);

export const userRoutes = app.routes();
