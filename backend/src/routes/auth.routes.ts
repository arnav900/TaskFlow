import { Router, Response } from "express";
import { regUser, loginUser } from "../controllers/auth.controller";
import { reqAuth, AuthRequest } from "../middleware/auth.middleware";

const router = Router();

router.post("/register",regUser);
router.post("/login",loginUser);

router.get("/me", reqAuth, (req: AuthRequest, res: Response) => {
    // If the code reaches here, reqAuth successfully called next()!
    res.status(200).json({
        message: "You made it past the bouncer!",
        userId: req.userId
    });
});

export default router;