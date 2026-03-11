import prisma from "../config/db";
import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";

export async function getUserProjects(req: AuthRequest, res: Response) {
  try {
    const id = req.user?.userId as number;
    const userProjects = await prisma.project.findMany({
      where: {
        memberships: {
          some: {
            userId: id,
          },
        },
      },
      include: {
        boards: true,
        memberships: {
          where: {
            userId: id,
          },
          select: {
            projectRole: true,
          },
        },
      },
    });
    return res.status(200).json(userProjects);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch projects" });
  }
}

export async function createUserProject(req: AuthRequest, res: Response) {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res
        .status(400)
        .json({ message: "Please add a name to your project" });
    }

    const newProject = await prisma.project.create({
      data: {
        name: name,
        description: description,
        memberships: {
          create: {
            userId: req.user!.userId,
            projectRole: "ADMIN",
          },
        },

        boards: {
          create: {
            name: "Main Board",
          },
        },
      },
    });

    return res.status(201).json(newProject);
  } catch (error) {
    return res.status(500).json({ message: "Failed to create project" });
  }
}

// /api/projects/:projectId/members
export async function addProjectMember(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const { member, role } = req.body;
    const requesterId = req.user!.userId;
    const requesterRole = req.user!.role;
  } catch (error) {}
}

export async function getSingleProject(req: AuthRequest, res: Response) {
  try{
    const id = req.user?.userId as number;
    const {projectId} = req.params;
    const numberProjectId = Number(projectId);
    const curProject = await prisma.project.findFirst({
      where: {
        id: numberProjectId,
        memberships: {
          some:{ 
            userId: req.user!.userId 
          } 
        }
      },
      include:{
        boards:true,
        memberships:true,
      }
    })
    if (!curProject) { return res.status(404).json({message: "Project not found"}); }
    return res.status(200).json(curProject);
  }
  catch(error){
    return res.status(500).json({ message: "Failed to fetch projects" });
  }
}