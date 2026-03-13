import { Router } from "express";
import { createBoard, getBoards } from "../controllers/board.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router();

router.post("/:projectId/boards/create", reqAuth, createBoard);
router.get("/:projectId/boards", reqAuth, getBoards);
