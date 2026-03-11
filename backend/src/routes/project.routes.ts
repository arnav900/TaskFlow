import { Router, Response } from "express";
import {
  getUserProjects,
  createUserProject,
} from "../controllers/project.controller";
import { reqAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/", reqAuth, getUserProjects);

router.post("/", reqAuth, createUserProject);

export default router;
