import prisma from "../config/db";
import { Router, Response } from "express";
import { reqAuth, AuthRequest } from "../middleware/auth.middleware";

const router = Router();
router.get("/",reqAuth,async (req: AuthRequest, res: Response)=> {
    const id = req.user?.userId as number
    try {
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

router.post("/", reqAuth, async (req: AuthRequest, res: Response) => {
  try{
    const { name, description } = req.body;
    if(!name)return res.status(400).json({message:"Please add a name to your project"});
    const newProject = await prisma.project.create({
      data: {
        name: name,
        description: description,
        
        memberships: {
          create: {
            userId: req.user!.userId,
            projectRole: "ADMIN" 
          }
        },
        
        boards: {
          create: {
            name: "Main Board"
          }
        }
      }
    });
    res.status(201).json(newProject); 
  }
  catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ message: "Failed to create project" });
  }
})

export default router;