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

    // Check if user is a viewer or not

    if (!membership) {
      return res.status(403).json({ message: "Forbidden" });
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

export async function moveIssues(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const { targetColumnId } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;
  } catch (error) {
    return res.status(500).json({ message: "Failed to move issue" });
  }
}

export async function reorderIssues(req: AuthRequest, res: Response) {
  try {
    const { columnId } = req.params;
    const { issues } = req.body; // Expected format: [{ issueId: number, newOrderIndex: number }, ...]
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!columnId || !Array.isArray(issues)) {
      return res.status(400).json({
        message: "Missing required fields: columnId, issues (array)",
      });
    }

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const column = await prisma.column.findFirst({
      where: {
        id: Number(columnId),
      },
    });

    if (!column) {
      return res.status(404).json({ message: "Column not found" });
    }

    const updatedIssuesOrder = issues.map(
      (issue: { issueId: number; newOrderIndex: number }) =>
        prisma.column.update({
          where: {
            id: Number(issue.issueId),
          },
          data: {
            orderIndex: issue.newOrderIndex,
          },
        }),
    );

    await prisma.$transaction(updatedIssuesOrder);

    return res.status(200).json({ message: "Issues reordered successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to reorder issues" });
  }
}
