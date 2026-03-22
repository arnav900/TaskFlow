import prisma from "../config/db";
import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";

const validProjectRoles = ["ADMIN", "MEMBER", "VIEWER"] as const;

export async function getUserProjects(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId as number;
    const userProjects = await prisma.project.findMany({
      where: {
        memberships: {
          some: {
            userId,
          },
        },
      },
      include: {
        memberships: {
          where: {
            userId,
          },
          select: {
            projectRole: true,
          },
        },
      },
    });
    return res.status(200).json(userProjects);
  } catch (error) {
    console.log("Error fetching user projects:", error);
    return res.status(500).json({ message: "Failed to fetch projects" });
  }
}

export async function createUserProject(req: AuthRequest, res: Response) {
  try {
    const { name, description } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;
    if (!name) {
      return res
        .status(400)
        .json({ message: "Please add a name to your project" });
    }

    if (userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "Only global admins can create projects" });
    }

    const newProject = await prisma.project.create({
      data: {
        name: name,
        description: description,
        memberships: {
          create: {
            userId: userId,
            projectRole: "ADMIN",
          },
        },
      },
    });

    return res.status(201).json(newProject);
  } catch (error) {
    console.log("Error creating project:", error);
    return res.status(500).json({ message: "Failed to create project" });
  }
}

export async function updateProject(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const { name, description } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!name) {
      return res
        .status(400)
        .json({ message: "Please add a name to your project" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(projectId),
        },
      },
    });

    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    if (membership.projectRole !== "ADMIN" && userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "Only project admins can update the project" });
    }

    const updatedProject = await prisma.project.update({
      where: { id: Number(projectId) },
      data: {
        name,
        description,
      },
    });

    return res.status(200).json(updatedProject);
  } catch (error) {
    console.log("Error updating project:", error);
    return res.status(500).json({ message: "Failed to update project" });
  }
}

export async function addProjectMember(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const { memberId, role } = req.body;
    const requesterId = req.user?.userId;
    const requesterRole = req.user?.role;

    if (!requesterId || !requesterRole || !memberId || !projectId || !role) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!validProjectRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid project role" });
    }

    const requesterMembership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: requesterId,
          projectId: Number(projectId),
        },
      },
    });

    const isGlobalAdmin = requesterRole === "ADMIN";

    if (!requesterMembership && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    const isProjectAdmin = requesterMembership?.projectRole === "ADMIN";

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
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    return res.status(201).json({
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
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;
    const { projectId } = req.params;
    const curProject = await prisma.project.findFirst({
      where: {
        id: Number(projectId),
        memberships: {
          some: {
            userId,
          },
        },
      },
      include: {
        boards: true,
        memberships: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(projectId),
        },
      },
      select: {
        projectRole: true,
      },
    });
    if (!curProject) {
      return res.status(404).json({ message: "Project not found" });
    }
    return res.status(200).json({
      project: curProject,
      role: membership?.projectRole,
      globalRole: userRole,
    });
  } catch (error) {
    console.log("Error fetching project:", error);
    return res.status(500).json({ message: "Failed to fetch project" });
  }
}

export async function unarchiveProject(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(projectId),
        },
      },
    });

    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    if (membership.projectRole !== "ADMIN" && userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "Only project admins can unarchive the project" });
    }

    await prisma.project.update({
      where: { id: Number(projectId) },
      data: {
        isArchived: false,
      },
    });

    return res.status(200).json({ message: "Project unarchived successfully" });
  } catch (error) {
    console.log("Error unarchiving project:", error);
    return res.status(500).json({ message: "Failed to unarchive project" });
  }
}

export async function archiveProject(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(projectId),
        },
      },
    });

    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    if (membership.projectRole !== "ADMIN" && userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "Only project admins can archive the project" });
    }

    await prisma.project.update({
      where: { id: Number(projectId) },
      data: {
        isArchived: true,
      },
    });

    return res.status(200).json({ message: "Project archived successfully" });
  } catch (error) {
    console.log("Error archiving project:", error);
    return res.status(500).json({ message: "Failed to archive project" });
  }
}

export async function searchUsers(req: AuthRequest, res: Response) {
  try {
    const q = req.query.q as string;
    if (q.trim() === "") {
      return res.status(400).json({ message: "Query cannot be empty" });
    }

    const users = await prisma.user.findMany({
      where: {
        username: {
          startsWith: q,
        },
      },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
      },
      take: 10,
    });

    res.status(200).json(users);
  } catch (error) {
    console.log("Error searching users:", error);
    return res.status(500).json({ message: "Failed to search users" });
  }
}
