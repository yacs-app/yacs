import Router from "@koa/router";
import { all } from "./label.controller";

const router = new Router({
    prefix: "/labels",
});

router.get("/", all);

export const labelRoutes = router.routes();
