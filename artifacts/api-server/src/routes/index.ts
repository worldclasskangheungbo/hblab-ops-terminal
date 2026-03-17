import { Router, type IRouter } from "express";
import healthRouter from "./health";
import itemsRouter from "./items";
import channelsRouter from "./channels";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(itemsRouter);
router.use(channelsRouter);
router.use(settingsRouter);

export default router;
