import {Router} from "express"
import { regUser, loginUser } from "../controllers/auth.controller";

const router = Router();

router.post("/register",regUser);
router.post("/login",loginUser);

export default router;