import { Router } from "express";
import { reqAuth } from "../middleware/auth.middleware";
import {
  getNotifications,
  markNotificationAsRead,
} from "../controllers/notification.controller";

const router = Router();

router.get("/", reqAuth, getNotifications);
router.patch("/:notificationId/read", reqAuth, markNotificationAsRead);

export default router;
