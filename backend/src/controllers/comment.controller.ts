import { Prisma } from "@prisma/client";
import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import prisma from "../config/db";

export async function createComment(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const { richText, rawText } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!richText || !rawText) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const issue = await prisma.issue.findUnique({
      where: { id: Number(issueId) },
      select: { id: true, title: true, assigneeId: true, boardId: true },
    });

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const board = await prisma.board.findUnique({
      where: { id: issue.boardId },
      select: { projectId: true },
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

    const isGlobalAdmin = userRole === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Forbidden: You are not a member of this project." });
    }

    if (membership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Forbidden: Viewers cannot add comments." });
    }

    const mentionRegex = "/@(\w+)/g";
    const mentionedNames = [...rawText.matchAll(mentionRegex)].map((m) => m[1]);

    let mentionedUsers: { id: number }[] = [];
    if (mentionedNames.length > 0) {
      mentionedUsers = await prisma.user.findMany({
        where: { name: { in: mentionedNames } },
        select: { id: true },
      });
    }

    const transactionActions: Prisma.PrismaPromise<unknown>[] = [];

    // Action A: Save the text
    transactionActions.push(
      prisma.comment.create({
        data: {
          richText: richText,
          rawText: rawText,
          issueId: Number(issueId),
          authorId: userId,
        },
      }),
    );

    // Action B: Generate Notifications
    mentionedUsers.forEach((mentionedUser) => {
      if (mentionedUser.id !== userId) {
        transactionActions.push(
          prisma.notification.create({
            data: {
              userId: mentionedUser.id,
              actorId: userId,
              issueId: Number(issueId),
              type: "MENTION",
              message: `You were mentioned in a comment on: ${issue.title}`,
            },
          }),
        );
      }
    });

    transactionActions.push(
      prisma.auditLog.create({
        data: {
          issueId: Number(issueId),
          actorId: userId,
          eventType: "COMMENT_CREATED",
          oldValue: null,
          newValue: `Comment created on issue: ${issue.title}`,
        },
      }),
    );

    // Only notify the assignee if the task is actually assigned to someone!
    if (issue.assigneeId) {
      transactionActions.push(
        prisma.notification.create({
          data: {
            userId: Number(issue.assigneeId),
            actorId: Number(userId),
            issueId: Number(issueId),
            type: "COMMENT_ADDED",
            message: `A new comment was added to issue: ${issue.title}`,
          },
        }),
      );
    }

    const results = await prisma.$transaction(transactionActions);

    return res.status(201).json({
      message: "Comment created successfully",
      comment: results[0],
    });
  } catch (error) {
    console.error("Error creating comment:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function getComments(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const issue = await prisma.issue.findUnique({
      where: { id: Number(issueId) },
      select: { id: true, boardId: true },
    });

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const board = await prisma.board.findUnique({
      where: { id: issue.boardId },
      select: { projectId: true },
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

    const isGlobalAdmin = userRole === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Forbidden: You are not a member of this project." });
    }

    if (membership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Forbidden: Viewers cannot add comments." });
    }

    const comments = await prisma.comment.findMany({
      where: {
        issueId: Number(issueId),
      },
      orderBy: { createdAt: "asc" },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
    // RawText, Timestamps
    return res.status(200).json({ comments });
  } catch (error) {
    console.error("Error fetching comments:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function deleteComment(req: AuthRequest, res: Response) {
  try {
    const { commentId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    const comment = await prisma.comment.findUnique({
      where: { id: Number(commentId) },
      select: { id: true, authorId: true, issueId: true },
    });

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const issue = await prisma.issue.findUnique({
      where: { id: comment.issueId },
      select: { boardId: true },
    });

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const board = await prisma.board.findUnique({
      where: { id: issue.boardId },
      select: { projectId: true },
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

    const isGlobalAdmin = userRole === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Forbidden: You are not a member of this project." });
    }

    if (membership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res
        .status(403)
        .json({ message: "Forbidden: Viewers cannot add comments." });
    }
    if (comment.authorId !== userId && userRole !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden" });
    }

    await prisma.comment.delete({
      where: { id: Number(commentId) },
    });

    return res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function editComment(req: AuthRequest, res: Response) {
  try {
    const { commentId } = req.params;
    const { richText, rawText } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!richText || !rawText) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const comment = await prisma.comment.findUnique({
      where: { id: Number(commentId) },
      select: { id: true, authorId: true },
    });

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    if (comment.authorId !== userId && userRole !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const updatedComment = await prisma.comment.update({
      where: { id: Number(commentId) },
      data: { richText, rawText, updatedAt: new Date(Date.now()) },
    });

    return res.status(200).json({
      message: "Comment updated successfully",
      comment: updatedComment,
    });
  } catch (error) {
    console.error("Error editing comment:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
