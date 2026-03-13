import { Router } from "express";
import { createBoard, getBoard } from "../controllers/board.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router();

router.post("/:projectId/boards", reqAuth, createBoard);
router.get("/:projectId/boards", reqAuth, getBoard);

export default router;
