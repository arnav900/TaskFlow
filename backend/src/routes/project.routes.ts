import { Router } from "express";
import boardRoutes from "./board.routes";
import {
  getUserProjects,
  createUserProject,
  getSingleProject,
  addProjectMember,
  searchUsers,
} from "../controllers/project.controller";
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
