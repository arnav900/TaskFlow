import { Router } from "express";
import { createIssue } from "../controllers/issue.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createIssue);

export default router;
