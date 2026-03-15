import { Router } from "express";
import {
  createIssue,
  reorderIssues,
  moveIssue,
  getIssue,
} from "../controllers/issue.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createIssue);
router.patch("/:issueId/move", reqAuth, moveIssue);
router.put("/boards/:boardId/columns/:columnId/reorder", reqAuth, reorderIssues);
router.get("/board/:boardId", reqAuth, getIssue);

export default router;
