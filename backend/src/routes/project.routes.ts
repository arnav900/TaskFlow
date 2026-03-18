import { Router } from "express";
import boardRoutes from "./board.routes";
import {
  getUserProjects,
  createUserProject,
  getSingleProject,
  addProjectMember,
} from "../controllers/project.controller";
import { searchUsers } from "../controllers/user.controller";
import { reqAuth } from "../middleware/auth.middleware";
import { getAllProjectMembers } from "../controllers/issue.controller";

const router = Router();

router.get("/", reqAuth, getUserProjects);
router.post("/", reqAuth, createUserProject);

router.get("/:projectId/search", reqAuth, searchUsers);
router.get("/:projectId", reqAuth, getSingleProject);
router.post("/:projectId/members", reqAuth, addProjectMember);
router.get("/:projectId/members", reqAuth, getAllProjectMembers);

router.use("/:projectId/boards", boardRoutes);

export default router;
