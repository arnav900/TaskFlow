import { Router } from "express";
import { createBoard, getBoard } from "../controllers/board.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createBoard);
router.get("/", reqAuth, getBoard);

export default router;
