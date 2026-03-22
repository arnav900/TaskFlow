import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockPrisma = {
  notification: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

jest.mock("../config/db", () => ({
  __esModule: true,
  default: mockPrisma,
}));

import {
  getNotifications,
  markNotificationAsRead,
} from "../controllers/notification.controller";

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe("notification controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("getNotifications returns 401 for unauthenticated requests", async () => {
    const req = { user: undefined } as any;
    const res = mockRes();

    await getNotifications(req, res as any);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorized" });
  });

  it("markNotificationAsRead returns 403 for other user's notification", async () => {
    const req = {
      params: { notificationId: "11" },
      user: { userId: 5 },
    } as any;
    const res = mockRes();

    mockPrisma.notification.findUnique.mockImplementation(async () => ({
      id: 11,
      userId: 6,
    }));

    await markNotificationAsRead(req, res as any);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      message: "You can only mark your own notifications as read",
    });
  });
});
