import Router from "koa-router";
import { getUsers, connect } from "./discover.controller";

const router = new Router({
    prefix: "/discover"
});

router.get("/users", getUsers);
router.get("/users/:user/connect", connect);

export const discoverRoutes = router.routes();
