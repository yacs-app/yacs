import Router from "@koa/router";
import { getUsers, getUser } from "./discover-handler";

const router = new Router({
  prefix: "/discover",
});

router.get("/users", getUsers);
router.get("/users/:user", getUser);

export const discoverRoutes = router.routes();
