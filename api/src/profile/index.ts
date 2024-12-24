import Router from "@koa/router";
import { getLabels } from "./profile.controller";

const app = new Router({
    prefix: "/profile",
});

app.get("/labels", getLabels);

export const profileRoutes = app.routes();
