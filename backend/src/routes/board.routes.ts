import { Router } from "express";
import {
  createBoard,
  getBoard,
  reorderColumns,
  addColumn,
} from "../controllers/board.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createBoard);
router.get("/:boardId", reqAuth, getBoard);
router.patch("/reorderColumns", reqAuth, reorderColumns);
router.post("/:boardId/addColumn", reqAuth, addColumn)

export default router;
