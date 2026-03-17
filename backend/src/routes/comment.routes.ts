import { Router } from "express";
import {
  createComment,
  getComments,
  deleteComment,
  editComment,
} from "../controllers/comment.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router({ mergeParams: true });

router.post("/", reqAuth, createComment);
router.get("/", reqAuth, getComments);
router.delete("/:commentId", reqAuth, deleteComment);
router.patch("/:commentId", reqAuth, editComment);

export default router;
