import { Router } from "express";
import courseRouter from "./course.routes";

const rootRouter = Router();

// Mount all course and registration routes on the root
rootRouter.use("/", courseRouter);

export default rootRouter;
