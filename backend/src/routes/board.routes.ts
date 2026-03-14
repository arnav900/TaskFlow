import { Router } from "express";
import {
  createBoard,
  getBoard,
  reorderColumns,
  addColumn,
  renameColumn,
  deleteColumn,
} from "../controllers/board.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createBoard);
router.get("/:boardId", reqAuth, getBoard);
router.patch("/reorderColumns", reqAuth, reorderColumns);
router.post("/:boardId/addColumn", reqAuth, addColumn);
router.patch("/:boardId/columns/:columnId", reqAuth, renameColumn);
router.delete("/:boardId/columns/:columnId", reqAuth, deleteColumn);

export default router;
