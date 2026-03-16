import { Router } from "express";
import {
  createIssue,
  reorderIssues,
  getIssue,
  editIssue,
} from "../controllers/issue.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createIssue);
//router.patch("/:issueId/move", reqAuth, moveIssue);
router.put(
  "/boards/:boardId/columns/:columnId/reorder",
  reqAuth,
  reorderIssues,
);
router.get("/board/:boardId", reqAuth, getIssue);
router.patch("/boards/:boardId/issues/:issueId", reqAuth, editIssue);

export default router;
