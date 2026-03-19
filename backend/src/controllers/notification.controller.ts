import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import prisma from "../config/db";

export async function getNotifications(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId as number;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        actor: { select: { id: true, name: true, avatarUrl: true } },
        issue: { select: { id: true, title: true } },
      },
    });

    return res.status(200).json({ notifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function markNotificationAsRead(req: AuthRequest, res: Response) {
  try {
    const { notificationId } = req.params;
    const userId = req.user?.userId as number;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const notification = await prisma.notification.findUnique({
      where: { id: Number(notificationId) },
    });

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    if (notification.userId != userId) {
      return res
        .status(403)
        .json({ message: "You can only mark your own notifications as read" });
    }

    const updatedNotification = await prisma.notification.update({
      where: {
        id: Number(notificationId),
      },
      data: {
        isRead: true,
      },
    });

    return res.status(200).json({ notification: updatedNotification });
  } catch (error) {
    console.log("Error marking notification as read:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
