import prisma from "../config/db";
import { Router, Response } from "express";
import { reqAuth, AuthRequest } from "../middleware/auth.middleware";

const router = Router();
router.get("/",reqAuth,async (req: AuthRequest, res: Response)=> {
    const id = req.user?.userId as number
    try {
  // 1. Fetch the projects and their associated boards
  const userProjects = await prisma.project.findMany({
    where: {
      memberships: {
        some: {
          userId: req.user!.userId
        }
      }
    },
    include: {
      boards: true, 
      
      // Optional: Grab the user's role in this project just in case the frontend needs it
      memberships: {
        where: {
          userId: req.user!.userId
        },
        select: {
          projectRole: true 
        }
      }
    }
  });
  res.status(200).json(userProjects);
} catch (error) {
  console.error("Error fetching dashboard data:", error);
  res.status(500).json({ message: "Failed to fetch projects" });
}
})

export default router;