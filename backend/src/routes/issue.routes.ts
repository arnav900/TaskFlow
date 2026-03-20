import { Router } from "express";
import {
  createIssue,
  reorderIssues,
  getIssue,
  editIssue,
  assignIssue,
  deleteIssue,
  getActivityTimeline,
} from "../controllers/issue.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createIssue);
router.put(
  "/boards/:boardId/columns/:columnId/reorder",
  reqAuth,
  reorderIssues,
);

router.get("/board/:boardId", reqAuth, getIssue);
router.get("/:issueId/activity", reqAuth, getActivityTimeline);
router.patch("/:issueId", reqAuth, editIssue);
router.patch("/:issueId/assign", reqAuth, assignIssue);
router.delete("/:issueId", reqAuth, deleteIssue);

export default router;
