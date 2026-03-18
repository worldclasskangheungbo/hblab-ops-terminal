import { Router, type IRouter } from "express";
import healthRouter from "./health";
import itemsRouter from "./items";
import channelsRouter from "./channels";
import settingsRouter from "./settings";
import claudeRouter from "./claude";
import thumbnailRouter from "./thumbnail";

const router: IRouter = Router();

router.use(healthRouter);
router.use(itemsRouter);
router.use(channelsRouter);
router.use(settingsRouter);
router.use(claudeRouter);
router.use(thumbnailRouter);

export default router;
