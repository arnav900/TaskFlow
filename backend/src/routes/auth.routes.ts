import {Router} from "express"
import {regUser} from "../controllers/auth.controller"

const router = Router();

router.post("/register",regUser);

export default router;