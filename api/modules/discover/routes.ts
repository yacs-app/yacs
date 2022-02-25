import Router from "koa-router";
import { getUsers } from "./discover.controller";

const router = new Router({
    prefix: "/discover",
});

router.get("/users", getUsers);

export const discoverRoutes = router.routes();
