import { Response } from "express";
import prisma from "../config/db";
import { AuthRequest } from "../middleware/auth.middleware";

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

    if (!boardId || !columnId || !type || !title || !priority) {
      return res.status(400).json({
        message:
          "Missing required fields: boardId, columnId, type, title, priority",
      });
    }

    const validTypes = ["STORY", "TASK", "BUG"];
    const validPriorities = ["LOW", "MEDIUM", "HIGH"];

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
