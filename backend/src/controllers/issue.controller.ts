import { Response } from "express";
import prisma from "../config/db";
import { AuthRequest } from "../middleware/auth.middleware";

const validTypes = ["STORY", "TASK", "BUG"];
const validPriorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export async function createIssue(req: AuthRequest, res: Response) {
  try {
    const {
      boardId,
      columnId,
      type,
      title,
      description,
      priority,
      parentStoryId,
      assigneeId,
      dueDate,
    } = req.body;

    const reporterId = req.user?.userId;

    if (!reporterId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const targetColumn = await prisma.column.findUnique({
      where: { id: Number(columnId) },
    });

    if (targetColumn && targetColumn.wipLimit !== null) {
      const currentIssueCount = await prisma.issue.count({
        where: { columnId: Number(columnId) },
      });

      if (currentIssueCount >= targetColumn.wipLimit) {
        return res.status(400).json({ 
          message: `Cannot add task. Column has reached its WIP limit of ${targetColumn.wipLimit}.` 
        });
      }
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
      },
    });

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: reporterId,
          projectId: Number(board?.projectId),
        },
      },
    });

    if (!membership) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const isGlobalAdmin = req.user?.role === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (membership.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res.status(403).json({ message: "Viewers cannot create issues" });
    }

    if (!boardId || !columnId || !type || !title || !priority) {
      return res.status(400).json({
        message:
          "Missing required fields: boardId, columnId, type, title, priority",
      });
    }

    if (!validTypes.includes(type.toUpperCase())) {
      return res.status(400).json({ message: "Invalid issue type" });
    }

    if (!validPriorities.includes(priority.toUpperCase())) {
      return res.status(400).json({ message: "Invalid issue priority" });
    }

    if (
      (type.toUpperCase() === "TASK" || type.toUpperCase() === "BUG") &&
      parentStoryId
    ) {
      const parentStory = await prisma.issue.findUnique({
        where: {
          id: Number(parentStoryId),
        },
      });

      if (!parentStory || parentStory.type !== "STORY") {
        return res.status(400).json({
          message: "Parent story not found or invalid for TASK/BUG",
        });
      }
    }
    const newIssue = await prisma.issue.create({
      data: {
        boardId: Number(boardId),
        columnId: Number(columnId),
        type,
        title,
        description,
        priority,
        parentStoryId: parentStoryId ? Number(parentStoryId) : null,
        assigneeId: assigneeId ? Number(assigneeId) : null,
        reporterId: reporterId,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
    });

    return res.status(201).json(newIssue);
  } catch (error) {
    return res.status(500).json({ message: "Failed to create issue" });
  }
}

export async function getIssue(req: AuthRequest, res: Response) {
  try {
    const { boardId } = req.params;
    const reporterId = req.user?.userId as number;

    if (!boardId) {
      return res
        .status(400)
        .json({ message: "Missing required field: boardId" });
    }

    if (!reporterId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
      },
    });

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: reporterId,
          projectId: Number(board?.projectId),
        },
      },
    });

    if (!membership) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const isGlobalAdmin = req.user?.role === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const issues = await prisma.issue.findMany({
      where: {
        boardId: Number(boardId),
      },
      orderBy: {
        orderIndex: "asc",
      },
      include: {
        assignee: { select: { id: true, name: true, avatarUrl: true } },
        reporter: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
    return res.status(200).json(issues);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch issue" });
  }
}

export async function moveIssue(req: AuthRequest, res: Response) {
  try {
    const { boardId, issueId } = req.params;
    const { targetColumnId } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!boardId) {
      return res
        .status(400)
        .json({ message: "Missing required field: boardId" });
    }

    if (!issueId) {
      return res
        .status(400)
        .json({ message: "Missing required field: issueId" });
    }
    if (!targetColumnId) {
      return res
        .status(400)
        .json({ message: "Missing required field: targetColumnId" });
    }

    if (!userId || !userRole) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
      },
    });

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: Number(userId),
          projectId: Number(board?.projectId),
        },
      },
    });

    const isGlobalAdmin = req.user?.role === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (membership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res.status(403).json({ message: "Viewers cannot move issues" });
    }

    const issue = await prisma.issue.findUnique({
      where: {
        id: Number(issueId),
      },
      include: {
        column: true,
      },
    });

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }
    const targetColumn = await prisma.column.findUnique({
      where: {
        id: Number(targetColumnId),
      },
    });

    if (!targetColumn) {
      return res.status(404).json({ message: "Target column not found" });
    }

    if (targetColumn.wipLimit !== null) {
      const totalIssuesInTargetColumn = await prisma.issue.count({
        where: {
          columnId: Number(targetColumnId),
        },
      });

      if (totalIssuesInTargetColumn >= targetColumn.wipLimit) {
        return res.status(400).json({
          message:
            "Cannot move issue. Target column has reached its WIP limit.",
        });
      }

      const [updatedIssue, auditLog] = await prisma.$transaction([
        prisma.issue.update({
          where: {
            id: Number(issueId),
          },
          data: {
            columnId: Number(targetColumnId),
            orderIndex: totalIssuesInTargetColumn + 1,
          },
        }),
        prisma.auditLog.create({
          data: {
            issueId: Number(issueId),
            actorId: userId,
            eventType: "STATUS_CHANGE",
            oldValue: issue.column.name,
            newValue: targetColumn.name,
          },
        }),
      ]);
      return res.status(200).json({ issue: updatedIssue, auditLog });
    }
  } catch (error) {
    return res.status(500).json({ message: "Failed to move issue" });
  }
}

export async function reorderIssues(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
    const { issues } = req.body; // Expected format: [{ issueId: number, newOrderIndex: number }, ...]
    const userId = req.user?.userId as number;

    if (!columnId || !Array.isArray(issues)) {
      return res.status(400).json({
        message: "Missing required fields: columnId, issues (array)",
      });
    }

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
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

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(board?.projectId),
        },
      },
    });

    const isGlobalAdmin = req.user?.role === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (membership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res.status(403).json({ message: "Viewers cannot move issues" });
    }

    const column = await prisma.column.findUnique({
      where: {
        id: Number(columnId),
      },
    });

    if (!column) {
      return res.status(404).json({ message: "Column not found" });
    }

    if (column.wipLimit !== null && issues.length > column.wipLimit) {
      return res.status(400).json({ 
        message: `Cannot move task. Target column exceeds WIP limit of ${column.wipLimit}.` 
      });
    }

    const updatedIssuesOrder = issues.map(
      (issue: { issueId: number; newOrderIndex: number }) =>
        prisma.issue.update({
          where: {
            id: Number(issue.issueId),
          },
          data: {
            orderIndex: issue.newOrderIndex,
            columnId: Number(columnId),
          },
        }),
    );

    await prisma.$transaction(updatedIssuesOrder);

    return res.status(200).json({ message: "Issues reordered successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to reorder issues" });
  }
}
