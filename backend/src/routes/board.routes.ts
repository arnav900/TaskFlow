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
router.get("/", reqAuth, getBoard);
router.get("/", reqAuth, reorderColumns);
router.get("/", reqAuth, addColumn);

export default router;
