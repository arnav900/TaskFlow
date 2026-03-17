import { Router } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  createComment,
  getComments,
  deleteComment,
  editComment,
} from "../controllers/comment.controller";

const router = Router({ mergeParams: true });

router.post("/", createComment);
router.get("/", getComments);
router.delete("/:commentId", deleteComment);
router.patch("/:commentId", editComment);

export default router;
