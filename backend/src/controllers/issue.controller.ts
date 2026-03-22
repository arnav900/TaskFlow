import { Response } from "express";
import prisma from "../config/db";
import { AuthRequest } from "../middleware/auth.middleware";
import { Issue, Prisma } from "@prisma/client";

const validIssueTypes = ["STORY", "TASK", "BUG"];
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
    if (!boardId || !columnId || !type || !title || !priority) {
      return res.status(400).json({
        message: "Missing required fields!",
      });
    }
    const targetColumn = await prisma.column.findUnique({
      where: { id: Number(columnId) },
    });

    if (targetColumn && targetColumn.wipLimit !== null) {
      const currentIssueCount = await prisma.issue.count({
        where: { columnId: Number(columnId), type: { not: "STORY" } },
      });

      if (currentIssueCount >= targetColumn.wipLimit) {
        return res.status(400).json({
          message: `Cannot add task. Column has reached its WIP limit of ${targetColumn.wipLimit}.`,
        });
      }
    }

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
        resolvedStatus: true,
        closedStatus: true,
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

    const isGlobalAdmin = req.user?.role === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (membership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res.status(403).json({ message: "Viewers cannot create issues" });
    }

    const normalizedType = type.toUpperCase();

    if (!validIssueTypes.includes(normalizedType)) {
      return res.status(400).json({ message: "Invalid issue type" });
    }

    if (!validPriorities.includes(priority.toUpperCase())) {
      return res.status(400).json({ message: "Invalid issue priority" });
    }

    if (parentStoryId) {
      if (normalizedType === "STORY") {
        return res.status(400).json({
          message: "A STORY cannot have a parentStoryId.",
        });
      }

      const parentIssue = await prisma.issue.findUnique({
        where: { id: Number(parentStoryId) },
      });

      if (!parentIssue || parentIssue.type !== "STORY") {
        return res.status(400).json({
          message: "Parent issue must be a STORY.",
        });
      }
    }

    const newIssue = await prisma.issue.create({
      data: {
        boardId: Number(boardId),
        columnId: Number(columnId),
        type: normalizedType,
        title,
        description,
        status: targetColumn?.name ? targetColumn.name : "DEFAULT",
        priority,
        isResolved:
          Boolean(board?.resolvedStatus) &&
          targetColumn?.name === board?.resolvedStatus,
        isClosed:
          Boolean(board?.closedStatus) &&
          targetColumn?.name === board?.closedStatus,
        resolvedAt:
          Boolean(board?.resolvedStatus) &&
          targetColumn?.name === board?.resolvedStatus
            ? new Date()
            : null,
        closedAt:
          Boolean(board?.closedStatus) &&
          targetColumn?.name === board?.closedStatus
            ? new Date()
            : null,
        parentStoryId: parentStoryId ? Number(parentStoryId) : null,
        assigneeId: assigneeId ? Number(assigneeId) : null,
        reporterId: reporterId,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
    });

    return res.status(201).json(newIssue);
  } catch (error) {
    console.log("Error creating issue:", error);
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
        resolvedStatus: true,
        closedStatus: true,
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
        reporter: {
          select: { id: true, name: true, avatarUrl: true, username: true },
        },
      },
    });

    const normalizedIssues = issues.map((issue) => ({
      ...issue,
      isResolved:
        issue.isResolved ||
        (Boolean(board?.resolvedStatus) && issue.status === board?.resolvedStatus),
      isClosed:
        issue.isClosed ||
        (Boolean(board?.closedStatus) && issue.status === board?.closedStatus),
    }));

    return res.status(200).json(normalizedIssues);
  } catch (error) {
    console.log("Error fetching issue:", error);
    return res.status(500).json({ message: "Failed to fetch issue" });
  }
}

export async function reorderIssues(req: AuthRequest, res: Response) {
  try {
    const { boardId, columnId } = req.params;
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

    const board = await prisma.board.findUnique({
      where: {
        id: Number(boardId),
      },
      select: {
        projectId: true,
        closedStatus: true,
        resolvedStatus: true,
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

    const isGlobalAdmin = userRole === "ADMIN";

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
      select: {
        name: true,
        wipLimit: true,
        orderIndex: true,
        issues: { select: { id: true } },
      },
    });

    if (!column) {
      return res.status(404).json({ message: "Column not found" });
    }

    if (column.wipLimit !== null && issues.length > column.wipLimit) {
      return res.status(400).json({
        message: `Cannot move task. Target column exceeds WIP limit of ${column.wipLimit}.`,
      });
    }

    const existingIssueIds = new Set(column.issues.map((issue) => issue.id));
    const newlyMovedIssues = issues.filter(
      (incomingIssue) => !existingIssueIds.has(incomingIssue.issueId),
    );

    const transactionActions: Prisma.PrismaPromise<unknown>[] = [];
    let activeParentStoryId: number | null = null;

    if (newlyMovedIssues.length > 0) {
      const movedIssueId = newlyMovedIssues[0].issueId;

      const previousColumnInfo = await prisma.issue.findUnique({
        where: { id: Number(movedIssueId) },
        select: {
          columnId: true,
          orderIndex: true,
          title: true,
          assigneeId: true,
          parentStoryId: true,
          column: { select: { name: true, orderIndex: true } },
        },
      });

      if (!previousColumnInfo) {
        return res.status(404).json({ message: "Issue not found" });
      }

      activeParentStoryId = previousColumnInfo.parentStoryId;

      if (
        Math.abs(column.orderIndex - previousColumnInfo.column.orderIndex) > 1
      ) {
        return res.status(400).json({
          message: "Cannot move issue more than one column at a time",
        });
      }

      const previousColumnId = previousColumnInfo.columnId;
      const previousColumnName = previousColumnInfo.column?.name;

      transactionActions.push(
        prisma.auditLog.create({
          data: {
            issueId: Number(movedIssueId),
            actorId: Number(userId),
            eventType: "ISSUE_MOVED",
            oldValue: previousColumnId
              ? previousColumnId.toString()
              : "Unassigned",
            newValue: columnId.toString(),
          },
        }),
      );

      if (
        previousColumnInfo.assigneeId &&
        previousColumnInfo.assigneeId !== userId
      ) {
        transactionActions.push(
          prisma.notification.create({
            data: {
              userId: Number(previousColumnInfo.assigneeId),
              actorId: Number(userId),
              issueId: Number(movedIssueId),
              type: "STATUS_CHANGED",
              message: `Task status changed from ${previousColumnName} to ${column.name} : ${previousColumnInfo.title}`,
            },
          }),
        );
      }
    }

    const updatedIssuesOrder = issues.map(
      (issueToMove: { issueId: number; newOrderIndex: number }) => {
        // 1. Is this the specific issue that came from another column?
        // (Note: movedIssueId might be undefined if they are just reordering within the same column)
        const isTheMovedIssue =
          issueToMove.issueId === newlyMovedIssues[0].issueId;

        // 2. Is the column they are dropping into the resolved column?
        const isTargetResolved = column.name === board.resolvedStatus;
        const isTargetClosed = column.name === board.closedStatus;

        return prisma.issue.update({
          where: { id: Number(issueToMove.issueId) },
          data: {
            orderIndex: issueToMove.newOrderIndex,
            columnId: Number(columnId),
            status: column.name,
            isResolved: isTargetResolved,
            isClosed: isTargetClosed,

            ...(isTheMovedIssue && {
              resolvedAt: isTargetResolved ? new Date() : null,
              closedAt: isTargetClosed ? new Date() : null,
            }),
          },
        });
      },
    );

    transactionActions.push(...updatedIssuesOrder);
    await prisma.$transaction(transactionActions);

    let didStoryMove = false;

    if (activeParentStoryId) {
      const parentStory = await prisma.issue.findUnique({
        where: { id: activeParentStoryId },
        include: {
          children: {
            include: { column: true },
          },
        },
      });

      if (parentStory && parentStory.children.length > 0) {
        const earliestChild = parentStory.children.reduce(
          (earliest, current) => {
            return current.column.orderIndex < earliest.column.orderIndex
              ? current
              : earliest;
          },
        );

        if (parentStory.columnId !== earliestChild.columnId) {
          await prisma.issue.update({
            where: { id: parentStory.id },
            data: {
              columnId: earliestChild.columnId,
              status: earliestChild.column.name,
              isResolved: earliestChild.column.name === board.resolvedStatus,
              isClosed: earliestChild.column.name === board.closedStatus,
            },
          });
          didStoryMove = true;
        }
      }
    }

    return res.status(200).json({
      message: "Issues reordered successfully",
      parentStoryUpdated: didStoryMove,
    });
  } catch (error) {
    console.log("Error reordering issues: ", error);
    return res.status(500).json({ message: "Failed to reorder issues" });
  }
}

export async function editIssue(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const { title, description, priority, type } = req.body;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!issueId) {
      return res
        .status(400)
        .json({ message: "Missing required field: issueId" });
    }

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const existingIssue = await prisma.issue.findUnique({
      where: { id: Number(issueId) },
      select: { boardId: true },
    });

    if (!existingIssue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const boardId = existingIssue.boardId;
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

    const issue = await prisma.issue.findUnique({
      where: { id: Number(issueId), boardId: Number(boardId) },
      select: { columnId: true },
    });

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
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
        .json({ message: "Forbidden: Not a project member" });
    }

    if (membership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res.status(403).json({ message: "Viewers cannot edit issues" });
    }

    const updatedData: Prisma.IssueUpdateInput = {
      boardId: Number(boardId),
      orderIndex: 0,
      type: type,
      title: title,
      description: description,
      priority: priority,
      dueDate: null,
      resolvedAt: new Date(),
      closedAt: new Date(),
    };

    const updatedIssue = await prisma.issue.update({
      where: { id: Number(issueId) },
      data: updatedData,
    });

    return res.status(200).json(updatedIssue);
  } catch (error) {
    console.log("Error editing issue:", error);
    return res.status(500).json({ message: "Failed to edit issue" });
  }
}

export async function deleteIssue(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!issueId) {
      return res
        .status(400)
        .json({ message: "Missing required field: issueId" });
    }

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const existingIssue = await prisma.issue.findUnique({
      where: { id: Number(issueId) },
      select: { boardId: true },
    });

    if (!existingIssue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: existingIssue.boardId,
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

    if (!membership) {
      return res
        .status(403)
        .json({ message: "Forbidden: Not a project member" });
    }
    if (membership?.projectRole === "VIEWER" && userRole !== "ADMIN") {
      return res.status(403).json({ message: "Viewers cannot delete issues" });
    }

    await prisma.issue.delete({
      where: {
        id: Number(issueId),
      },
    });

    return res.status(200).json({ message: "Issue deleted successfully" });
  } catch (error) {
    console.log("Error deleting issue:", error);
    return res.status(500).json({ message: "Failed to delete issue" });
  }
}

export async function assignIssue(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const { assigneeId } = req.body;
    const actorId = req.user?.userId as number;

    if (!issueId || !assigneeId) {
      return res.status(400).json({ message: "Missing required fields!" });
    }

    if (!actorId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const existingIssue = await prisma.issue.findUnique({
      where: {
        id: Number(issueId),
      },
      select: {
        boardId: true,
        assignee: {
          select: { id: true, name: true, avatarUrl: true },
        },
        title: true,
      },
    });

    if (!existingIssue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: existingIssue.boardId,
      },
      select: {
        projectId: true,
      },
    });

    const actorMembership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: actorId,
          projectId: Number(board?.projectId),
        },
      },
    });

    const isGlobalAdmin = req.user?.role === "ADMIN";

    if (!actorMembership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (actorMembership?.projectRole === "VIEWER" && !isGlobalAdmin) {
      return res.status(403).json({ message: "Viewers cannot assign issues" });
    }

    const assigneeMembership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: Number(assigneeId),
          projectId: Number(board?.projectId),
        },
      },
    });

    if (!assigneeMembership) {
      return res
        .status(400)
        .json({ message: "Assignee must be a member of the project" });
    }

    const transactionActions: Prisma.PrismaPromise<unknown>[] = [];

    transactionActions.push(
      prisma.issue.update({
        where: {
          id: Number(issueId),
        },
        data: {
          assigneeId: Number(assigneeId),
        },
      }),
    );

    transactionActions.push(
      prisma.auditLog.create({
        data: {
          issueId: Number(issueId),
          actorId,
          eventType: "ASSIGNEE_CHANGE",
          oldValue: existingIssue.assignee?.id
            ? existingIssue.assignee.id.toString()
            : "Unassigned",
          newValue: assigneeId.toString(),
        },
      }),
    );

    transactionActions.push(
      prisma.notification.create({
        data: {
          userId: Number(assigneeId),
          actorId: actorId,
          issueId: Number(issueId),
          type: "TASK_ASSIGNED",
          message: `You have been assigned to issue: ${existingIssue.title}`,
        },
      }),
    );

    const results = await prisma.$transaction(transactionActions);

    return res
      .status(200)
      .json({ message: "Issue assigned successfully", issue: results[0] });
  } catch (error) {
    console.log("Error assigning issue:", error);
    return res.status(500).json({ message: "Failed to assign issue" });
  }
}

export async function getAllProjectMembers(req: AuthRequest, res: Response) {
  try {
    const { projectId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!projectId) {
      return res
        .status(400)
        .json({ message: "Missing required field: projectId" });
    }

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const project = await prisma.project.findUnique({
      where: { id: Number(projectId) },
      select: { id: true, memberships: true },
    });

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId: Number(projectId),
        },
      },
    });

    const isGlobalAdmin = userRole === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const members = await prisma.projectMembership.findMany({
      where: { projectId: Number(projectId) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
          },
        },
      },
    });

    return res.status(200).json({ members });
  } catch (error) {
    console.log("Error fetching project members:", error);
    return res.status(500).json({ message: "Failed to fetch project members" });
  }
}

export async function getActivityTimeline(req: AuthRequest, res: Response) {
  try {
    const { issueId } = req.params;
    const userId = req.user?.userId as number;
    const userRole = req.user?.role as string;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const issue = await prisma.issue.findUnique({
      where: { id: Number(issueId) },
      include: {
        column: {
          include: {
            board: {
              select: {
                projectId: true,
              },
            },
          },
        },
      },
    });

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const membership = await prisma.projectMembership.findUnique({
      where: {
        userId_projectId: {
          userId: userId,
          projectId: issue.column.board.projectId,
        },
      },
    });

    const isGlobalAdmin = userRole === "ADMIN";

    if (!membership && !isGlobalAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const [auditLogs] = await Promise.all([
      prisma.auditLog.findMany({
        where: {
          issueId: Number(issueId),
        },
        include: {
          actor: { select: { id: true, name: true, username: true } },
        },
      }),
    ]);

    const timelineEvents = auditLogs.map((log) => ({
      id: `audit-${log.id}`,
      type: "AUDIT_LOG",
      action: log.eventType,
      user: log.actor,
      createdAt: log.timestamp,
      details: {
        oldValue: log.oldValue,
        newValue: log.newValue,
      },
    }));

    timelineEvents.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    return res.status(200).json({ timeline: timelineEvents });
  } catch (error) {
    console.log("Error getting activity timeline:", error);
    return res.status(500).json({ message: "Failed to get activity timeline" });
  }
}
