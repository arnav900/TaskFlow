import { Response } from "express";
import prisma from "../config/db";
import { AuthRequest } from "../middleware/auth.middleware";

export async function createBoard(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const { name } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorised: Please login!" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(projectId),
        },
      },
    });

    const isProjectAdmin = membership?.projectRole === "ADMIN";
    const isGlobalAdmin = userRole === "ADMIN";

    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    if (!isProjectAdmin && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can create boards" });
    }

    const newBoard = await prisma.board.create({
      data: {
        projectId: Number(projectId),
        name,
        columns: {
          create: [
            { name: "To Do", orderIndex: 0 },
            { name: "In Progress", orderIndex: 1 },
            { name: "In Review", orderIndex: 2 },
            { name: "Done", orderIndex: 3 },
          ],
        },
      },
      include: {
        columns: true,
      },
    });

    return res.status(201).json(newBoard);
  } catch (error) {
    return res.status(500).json({ message: "Failed to create board" });
  }
}

export async function getBoard(req: AuthRequest, res: Response) {
  try {
    const { boardId } = req.params;
    const { projectId } = req.params;
    const userId = req.user?.userId as number;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorised: Please login!" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(projectId),
        },
      },
    });

    if (!membership && req.user?.role !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      include: {
        columns: {
          include: {
            issues: true,
          },
          orderBy: { orderIndex: "asc" },
        },
      },
    });

    return res.status(200).json(board);
  } catch (error) {
    console.error("GET BOARD ERROR:", error)
    return res.status(500).json({ message: "Failed to fetch board" });
  }
}

export async function reorderColumns(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const { columns } = req.body; // Expected an array of key-value pairs with columnId and new orderIndex
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorised: Please login!" });
    }

    if (!Array.isArray(columns)) {
      return res
        .status(400)
        .json({ message: "Invalid columns format. Expected an array." });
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

    const isProjectAdmin = membership.projectRole === "ADMIN";
    const isGlobalAdmin = userRole === "ADMIN";

    if (!isProjectAdmin && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can reorder columns" });
    }

    const updateColumns = columns.map(
      (col: { columnId: number; orderIndex: number }) => {
        return prisma.column.update({
          where: { id: col.columnId },
          data: { orderIndex: col.orderIndex },
          include: { issues: true },
        });
      },
    );

    await prisma.$transaction(updateColumns);
    return res.status(200).json({ message: "Columns reordered successfully" });
  } catch (error) {
    console.log("Error: ", error);
    return res.status(500).json({ message: "Failed to reorder columns" });
  }
}

export async function addColumn(req: AuthRequest, res: Response) {
  try {
    const { boardId } = req.params;
    const { name, wiplimit } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorised: Please login!" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: board.projectId,
        },
      },
    });

    if (!membership && userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    const isProjectAdmin = membership?.projectRole === "ADMIN";
    const isGlobalAdmin = userRole === "ADMIN";

    if (!isProjectAdmin && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can add columns" });
    }

    const newOrderIndex = await prisma.column.count({
      where: {
        boardId: Number(boardId),
      },
    });

    const newColumn = await prisma.column.create({
      data: {
        name: name !== "" ? name : "New Column",
        boardId: Number(boardId),
        orderIndex: newOrderIndex,
        wipLimit: typeof wiplimit === "number" ? wiplimit : 10,
      },
      include: {
        issues: true,
      },
    });

    return res.status(201).json(newColumn);
  } catch (error) {
    return res.status(500).json({ message: "Failed to add column" });
  }
}

export async function renameColumn(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
    const { name } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorised: Please login!" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: board.projectId,
        },
      },
    });

    if (!membership && userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    const isProjectAdmin = membership?.projectRole === "ADMIN";
    const isGlobalAdmin = userRole === "ADMIN";

    if (!isProjectAdmin && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can rename columns" });
    }

    if (name.trim() === "") {
      return res.status(400).json({ message: "Column name cannot be empty" });
    }

    const updatedColumn = await prisma.column.update({
      where: {
        id: Number(columnId),
      },
      data: {
        name: name.trim(),
      },
      include: {
        issues: true,
      },
    });

    return res.status(201).json(updatedColumn);
  } catch (error) {
    return res.status(500).json({ message: "Failed to rename column" });
  }
}

export async function deleteColumn(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorised: Please login!" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: board.projectId,
        },
      },
    });

    if (!membership && userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    const isProjectAdmin = membership?.projectRole === "ADMIN";
    const isGlobalAdmin = userRole === "ADMIN";

    if (!isProjectAdmin && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can delete columns" });
    }

    const noOfIssues = await prisma.issue.count({
      where: {
        columnId: Number(columnId),
      },
    });

    if (noOfIssues > 0) {
      return res.status(400).json({
        message:
          "Cannot delete column with issues. Move issues to another column to delete.",
      });
    }

    await prisma.column.delete({
      where: {
        id: Number(columnId),
      },
    });

    return res.status(200).json({ message: "Column deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete column" });
  }
}

export async function updateWipLimit(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
    const { wiplimit } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorised: Please login!" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: board.projectId,
        },
      },
    });

    if (!membership && userRole !== "ADMIN") {
      return res
        .status(403)
        .json({ message: "You are not a member of this project" });
    }

    const isProjectAdmin = membership?.projectRole === "ADMIN";
    const isGlobalAdmin = userRole === "ADMIN";

    if (!isProjectAdmin && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Only project admins can update WIP limit" });
    }

    if (typeof wiplimit !== "number" || wiplimit < 0) {
      return res.status(400).json({ message: "Invalid WIP limit value" });
    }

    const updatedColumn = await prisma.column.update({
      where: {
        id: Number(columnId),
      },
      data: {
        wipLimit: wiplimit,
      },
      include: {
        issues: true,
      },
    });

    return res.status(200).json(updatedColumn);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update WIP limit" });
  }
}
