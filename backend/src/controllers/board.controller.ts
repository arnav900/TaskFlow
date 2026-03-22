import { Response } from "express";
import prisma from "../config/db";
import { AuthRequest } from "../middleware/auth.middleware";

async function securityChecks(
  userId: number,
  userRole: string,
  projectId: number,
) {

  if (!userId) {
    return [401, "Unauthorised: Please login!"];
  }

  const isGlobalAdmin = userRole === "ADMIN";

  if (isGlobalAdmin) {
    return true;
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
    return [403, "You are not a member of this project"];
  }

  const isProjectAdmin = membership?.projectRole === "ADMIN";

  if (!isProjectAdmin && !isGlobalAdmin) {
    return [403, "Only project/global admins can perform this action"];
  }

  return true;
}

export async function createBoard(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const { name } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const securityCheckResult = await securityChecks(
      userId,
      userRole,
      Number(projectId),
    );

    if (Array.isArray(securityCheckResult)) {
      return res
        .status(Number(securityCheckResult[0]))
        .json({ message: securityCheckResult[1] });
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
    });

    return res.status(201).json(newBoard);
  } catch (error) {
    console.log("Error creating board:", error);
    return res.status(500).json({ message: "Failed to create board" });
  }
}

export async function getBoard(req: AuthRequest, res: Response) {
  try {
    const { projectId, boardId } = req.params;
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
      select: {
        projectRole: true,
      },
    });

    if (!membership && userRole !== "ADMIN") {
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
            issues: {
              include: {
                assignee: {
                  select: {
                    name: true,
                  },
                },
                reporter: {
                  select: {
                    name: true,
                    username: true,
                  },
                },
              },
            },
          },
          orderBy: { orderIndex: "asc" },
        },
      },
    });

    return res.status(200).json({
      board: board,
      role: membership?.projectRole,
      globalRole: userRole,
    });
  } catch (error) {
    console.error("GET BOARD ERROR:", error);
    return res.status(500).json({ message: "Failed to fetch board" });
  }
}

export async function reorderColumns(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const { columns } = req.body; // Expected an array of key-value pairs with columnId and new orderIndex
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;
    if (!Array.isArray(columns)) {
      return res
        .status(400)
        .json({ message: "Invalid columns format. Expected an array." });
    }

    const securityCheckResult = await securityChecks(
      userId,
      userRole,
      Number(projectId),
    );

    if (Array.isArray(securityCheckResult)) {
      return res
        .status(Number(securityCheckResult[0]))
        .json({ message: securityCheckResult[1] });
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
    console.log("Error reordering columns: ", error);
    return res.status(500).json({ message: "Failed to reorder columns" });
  }
}

export async function addColumn(req: AuthRequest, res: Response) {
  try {
    const { boardId } = req.params;
    const { name, wiplimit } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!boardId || !name) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const securityCheckResult = await securityChecks(
      userId,
      userRole,
      Number(board.projectId),
    );

    if (Array.isArray(securityCheckResult)) {
      return res
        .status(Number(securityCheckResult[0]))
        .json({ message: securityCheckResult[1] });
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
    console.log("Error adding column: ", error);
    return res.status(500).json({ message: "Failed to add column" });
  }
}

export async function renameColumn(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
    const { name } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const securityCheckResult = await securityChecks(
      userId,
      userRole,
      Number(board.projectId),
    );

    if (Array.isArray(securityCheckResult)) {
      return res
        .status(Number(securityCheckResult[0]))
        .json({ message: securityCheckResult[1] });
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
    console.log("Error renaming column: ", error);
    return res.status(500).json({ message: "Failed to rename column" });
  }
}

export async function deleteColumn(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const securityCheckResult = await securityChecks(
      userId,
      userRole,
      Number(board.projectId),
    );

    if (Array.isArray(securityCheckResult)) {
      return res
        .status(Number(securityCheckResult[0]))
        .json({ message: securityCheckResult[1] });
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

    const columnToDelete = await prisma.column.findUnique({
      where: {
        id: Number(columnId),
      },
      select: {
        orderIndex: true,
      },
    });

    if (!columnToDelete) {
      return res.status(404).json({ message: "Column not found" });
    }

    await prisma.$transaction([
      prisma.column.delete({
        where: {
          id: Number(columnId),
        },
      }),
      prisma.column.updateMany({
        where: {
          boardId: Number(boardId),
          orderIndex: {
            gt: columnToDelete.orderIndex,
          },
        },
        data: {
          orderIndex: {
            decrement: 1,
          },
        },
      }),
    ]);

    return res.status(200).json({ message: "Column deleted successfully" });
  } catch (error) {
    console.log("Error deleting column: ", error);
    return res.status(500).json({ message: "Failed to delete column" });
  }
}

export async function updateWipLimit(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
    const { wiplimit } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const securityCheckResult = await securityChecks(
      userId,
      userRole,
      Number(board.projectId),
    );

    if (Array.isArray(securityCheckResult)) {
      return res
        .status(Number(securityCheckResult[0]))
        .json({ message: securityCheckResult[1] });
    }

    if (typeof wiplimit !== "number" || wiplimit < 0) {
      return res.status(400).json({ message: "Invalid WIP limit value" });
    }

    const totalIssueCount = await prisma.issue.count({
      where: {
        columnId: Number(columnId),
        type: { not: "STORY" },
      },
    });

    if (totalIssueCount > wiplimit) {
      return res.status(400).json({
        message: `Cannot set WIP limit to ${wiplimit} as there are already ${totalIssueCount} issues in this column.`,
      });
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
    console.log("Error updating WIP limit: ", error);
    return res.status(500).json({ message: "Failed to update WIP limit" });
  }
}

export async function updateBoard(req: AuthRequest, res: Response) {
  try {
    const { projectId, boardId } = req.params;
    const { name, closedStatus, resolvedStatus } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const securityCheckResult = await securityChecks(
      userId,
      userRole,
      Number(projectId),
    );

    if (Array.isArray(securityCheckResult)) {
      return res
        .status(Number(securityCheckResult[0]))
        .json({ message: securityCheckResult[1] });
    }

    const columnWithNames = await prisma.column.findMany({
      where: {
        boardId: Number(boardId),
      },
      select: {
        name: true,
      },
    });

    const columnNames = columnWithNames.map((col) => col.name);

    await prisma.board.update({
      where: {
        id: Number(boardId),
      },
      data: {
        name,
        closedStatus: columnNames.includes(closedStatus) ? closedStatus : null,
        resolvedStatus: columnNames.includes(resolvedStatus)
          ? resolvedStatus
          : null,
      },
    });

    return res.status(200).json({ message: "Board updated successfully. " });
  } catch (error) {
    console.log("Error updating board: ", error);
    return res.status(500).json({ message: "Failed to update board" });
  }
}
