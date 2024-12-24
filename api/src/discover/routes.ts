import Router from "@koa/router";
import { getUsers, connect, getUser } from "./discover.controller";

const router = new Router({
    prefix: "/discover",
});

router.get("/users", getUsers);
router.get("/users/:user", getUser);
router.get("/users/:user/connect", connect);

export const discoverRoutes = router.routes();
