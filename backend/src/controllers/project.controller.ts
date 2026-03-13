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
    const { memberId, role } = req.body;
    const requesterId = req.user!.userId;
    const requesterRole = req.user!.role;

    if (!requesterId || !requesterRole || !memberId || !projectId) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const requesterMembership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: requesterId,
          projectId: Number(projectId),
        },
      },
    });

    if (!requesterMembership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    const isProjectAdmin = requesterMembership?.projectRole === "ADMIN";
    const isGlobalAdmin = requesterRole === "ADMIN";

    if (!isProjectAdmin && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can add members" });
    }

    const existingMembership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: memberId,
          projectId: Number(projectId),
        },
      },
    });

    if (existingMembership) {
      return res
        .status(400)
        .json({ message: "User is already a member of this project" });
    }

    const newMembership = await prisma.projectMembership.create({
      data: {
        userId: memberId,
        projectId: Number(projectId),
        projectRole: role,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(201).json({
      message: "Member added successfully",
      member: newMembership,
    });
  } catch (error) {
    console.error("CRASH REPORT:", error);
    return res.status(500).json({ message: "Failed to add project member" });
  }
}

export async function getSingleProject(req: AuthRequest, res: Response) {
  try {
    const id = req.user?.userId as number;
    const { projectId } = req.params;
    const numberProjectId = Number(projectId);
    const curProject = await prisma.project.findFirst({
      where: {
        id: numberProjectId,
        memberships: {
          some: {
            userId: req.user!.userId,
          },
        },
      },
      include: {
        boards: true,
        memberships: true,
      },
    });
    if (!curProject) {
      return res.status(404).json({ message: "Project not found" });
    }
    return res.status(200).json(curProject);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch projects" });
  }
}
