import { Router, Response } from "express";
import {
  regUser,
  loginUser,
  refreshToken,
  logoutUser,
} from "../controllers/auth.controller";
import { reqAuth, AuthRequest } from "../middleware/auth.middleware";

const router = Router();

router.post("/register", regUser);
router.post("/login", loginUser);
router.post("/refresh", refreshToken);
router.post("/logout", logoutUser);

router.get("/me", reqAuth, (req: AuthRequest, res: Response) => {
  // If the code reaches here, reqAuth successfully called next()!
  res.status(200).json({
    message: "You made it past the bouncer!",
    userId: req.user?.userId,
  });
});

export default router;
