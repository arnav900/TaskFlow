import { Router } from "express";
import {
  createIssue,
  reorderIssues,
  moveIssue,
} from "../controllers/issue.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createIssue);
router.put("/:issueId/reorder", reqAuth, reorderIssues);
router.put("/:issueId/move", reqAuth, moveIssues);

export default router;
