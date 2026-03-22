import { Prisma } from "@prisma/client";
import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import prisma from "../config/db";

const mentionRegex = /(^|[^A-Za-z0-9_])@([A-Za-z0-9_]{1,30})/g;

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildRichTextFromRaw(rawText: string): string {
  if (!rawText) return "";

  let formatted = escapeHtml(rawText.replace(/\r\n/g, "\n"));
  const codeBlocks: string[] = [];

  // MULTI-LINE CODE BLOCKS
  formatted = formatted.replace(/```([\s\S]+?)```/g, (_match, code) => {
    codeBlocks.push(`<pre class="code-block"><code>${code}</code></pre>`);
    return `@@@CODE_${codeBlocks.length - 1}@@@`; // <-- Changed placeholder
  });

  // INLINE CODE
  formatted = formatted.replace(/`([^`]+)`/g, (_match, code) => {
    codeBlocks.push(`<code class="inline-code">${code}</code>`);
    return `@@@CODE_${codeBlocks.length - 1}@@@`; // <-- Changed placeholder
  });

  // LINKS
  formatted = formatted.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, 
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-link">$1</a>'
  );

  // UNORDERED LISTS
  formatted = formatted.replace(/(?:^|\n)([-*]\s+.*(?:\n[-*]\s+.*)*)/g, (match) => {
    const listItems = match.trim().split('\n').map(line => `<li>${line.replace(/^[-*]\s+/, '')}</li>`).join('');
    return `\n<ul>${listItems}</ul>\n`;
  });

  // ORDERED LISTS
  formatted = formatted.replace(/(?:^|\n)(\d+\.\s+.*(?:\n\d+\.\s+.*)*)/g, (match) => {
    const listItems = match.trim().split('\n').map(line => `<li>${line.replace(/^\d+\.\s+/, '')}</li>`).join('');
    return `\n<ol>${listItems}</ol>\n`;
  });

  // BASIC FORMATTING
  formatted = formatted.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  formatted = formatted.replace(/\*([^\n*]+?)\*/g, "<em>$1</em>");
  formatted = formatted.replace(/__(.+?)__/g, "<u>$1</u>");

  // NEWLINES
  formatted = formatted.replace(/\n/g, "<br />");

  // CLEANUP
  formatted = formatted.replace(/<br \/><ul>/g, "<ul>");
  formatted = formatted.replace(/<\/ul><br \/>/g, "</ul>");
  formatted = formatted.replace(/<br \/><ol>/g, "<ol>");
  formatted = formatted.replace(/<\/ol><br \/>/g, "</ol>");

  // RESTORE CODE BLOCKS
  formatted = formatted.replace(/@@@CODE_(\d+)@@@/g, (_match, index) => { 
    return codeBlocks[Number(index)] || "";
  });

  return formatted;
}

function extractMentionUsernames(rawText: string): string[] {
  const matches = [...rawText.matchAll(mentionRegex)];
  const uniqueUsernames = new Set<string>();

  for (const match of matches) {
    const username = match[2]?.trim().toLowerCase();
    if (username) uniqueUsernames.add(username);
  }

  return [...uniqueUsernames];
}

async function resolveMentionedProjectUserIds(
  projectId: number,
  rawText: string,
): Promise<number[]> {
  const mentionUsernames = extractMentionUsernames(rawText);
  if (mentionUsernames.length === 0) return [];

  const memberships = await prisma.projectMembership.findMany({
    where: { projectId },
    select: { user: { select: { id: true, username: true } } },
  });

  const userIdByUsername = new Map<string, number>();
  for (const membership of memberships) {
    userIdByUsername.set(
      membership.user.username.toLowerCase(),
      membership.user.id,
    );
  }

  const mentionedIds = new Set<number>();
  for (const username of mentionUsernames) {
    const userId = userIdByUsername.get(username);
    if (userId) mentionedIds.add(userId);
  }

  return [...mentionedIds];
}

export async function createComment(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const { rawText, parentCommentId } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!rawText || typeof rawText !== "string" || rawText.trim() === "") {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const normalizedRawText = rawText.trim();
    const generatedRichText = buildRichTextFromRaw(normalizedRawText);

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
    let parentComment = null;
    if (parentCommentId) {
      parentComment = await prisma.comment.findFirst({
        where: {
          id: Number(parentCommentId),
        },
      });

      if (!parentComment) {
        return res.status(400).json({ message: "Parent comment not found" });
      }

      if (parentComment.issueId != Number(issueId)) {
        return res.status(400).json({
          message: "Parent comment should belong to the same issue",
        });
      }
    }

    const mentionedUserIds = await resolveMentionedProjectUserIds(
      board.projectId,
      normalizedRawText,
    );

    const transactionActions: Prisma.PrismaPromise<unknown>[] = [];

    // Action A: Save the text
    transactionActions.push(
      prisma.comment.create({
        data: {
          richText: generatedRichText,
          rawText: normalizedRawText,
          issueId: Number(issueId),
          authorId: userId,
          parentCommentId: parentCommentId ? Number(parentCommentId) : null,
        },
        include: {
          author: { select: { id: true, name: true, avatarUrl: true } },
        },
      }),
    );

    if (parentCommentId) {
      if (parentComment && parentComment.authorId !== userId && !mentionedUserIds.includes(parentComment.authorId)) {
        transactionActions.push(
          prisma.notification.create({
            data: {
              userId: parentComment.authorId,
              actorId: userId,
              issueId: Number(issueId),
              type: "COMMENT_REPLY",
              message: `Someone replied to your comment on: ${issue.title}`,
            },
          })
        );
      }
    }

    // Action B: Generate Notifications
    mentionedUserIds.forEach((mentionedUserId) => {
      if (mentionedUserId !== userId) {
        transactionActions.push(
          prisma.notification.create({
            data: {
              userId: mentionedUserId,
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
      select: { id: true, authorId: true, issueId: true, rawText: true },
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

    const transactionActions: Prisma.PrismaPromise<unknown>[] = [];
    transactionActions.push(
      prisma.comment.delete({
        where: { id: Number(commentId) },
      }),
    );

    transactionActions.push(
      prisma.auditLog.create({
        data: {
          issueId: comment.issueId,
          actorId: userId,
          eventType: "COMMENT_DELETED",
          oldValue: `Comment deleted with text: ${comment.rawText}`,
          newValue: null,
        },
      }),
    );

    const [deletedComment] = await prisma.$transaction(transactionActions);

    return res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function editComment(req: AuthRequest, res: Response) {
  try {
    const { commentId } = req.params;
    const { rawText } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!rawText || typeof rawText !== "string" || rawText.trim() === "") {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const normalizedRawText = rawText.trim();
    const generatedRichText = buildRichTextFromRaw(normalizedRawText);

    const comment = await prisma.comment.findUnique({
      where: { id: Number(commentId) },
      select: { id: true, authorId: true, issueId: true, rawText: true },
    });

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    if (comment.authorId !== userId && userRole !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const issue = await prisma.issue.findUnique({
      where: { id: comment.issueId },
      select: { id: true, title: true, boardId: true },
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

    const oldMentionedIds = new Set(
      await resolveMentionedProjectUserIds(board.projectId, comment.rawText),
    );
    const newMentionedIds = new Set(
      await resolveMentionedProjectUserIds(board.projectId, normalizedRawText),
    );

    const newlyMentionedIds = [...newMentionedIds].filter(
      (id) => !oldMentionedIds.has(id) && id !== userId,
    );

    const transactionActions: Prisma.PrismaPromise<unknown>[] = [];

    transactionActions.push(
      prisma.comment.update({
        where: { id: Number(commentId) },
        data: { richText: generatedRichText, rawText: normalizedRawText },
      }),
    );

    for (const mentionedUserId of newlyMentionedIds) {
      transactionActions.push(
        prisma.notification.create({
          data: {
            userId: mentionedUserId,
            actorId: userId,
            issueId: comment.issueId,
            type: "MENTION",
            message: `You were mentioned in an updated comment on: ${issue.title}`,
          },
        }),
      );
    }

    transactionActions.push(
      prisma.auditLog.create({
        data: {
          issueId: comment.issueId,
          actorId: userId,
          eventType: "COMMENT_EDITED",
          oldValue: `Comment before edit: ${comment.rawText}`,
          newValue: `Comment after edit: ${normalizedRawText}`,
        },
      }),
    );

    const [updatedComment] = await prisma.$transaction(transactionActions);

    return res.status(200).json({
      message: "Comment updated successfully",
      comment: updatedComment,
    });
  } catch (error) {
    console.error("Error editing comment:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
