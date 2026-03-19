import { Router } from "express";
import {
  getUserProfile,
  updateUserProfile,
} from "../controllers/user.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/me", reqAuth, getUserProfile);
router.patch("/me", reqAuth, updateUserProfile);

export default router;
