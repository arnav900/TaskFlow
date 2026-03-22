import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockPrisma = {
  issue: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  board: {
    findUnique: jest.fn(),
  },
  projectMembership: {
    findUnique: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
  notification: {
    create: jest.fn(),
  },
  $transaction: jest.fn(),
};

jest.mock("../config/db", () => ({
  __esModule: true,
  default: mockPrisma,
}));

import { assignIssue, createIssue } from "../controllers/issue.controller";

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe("issue controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("createIssue returns 401 when user is missing", async () => {
    const req = {
      body: {
        boardId: 1,
        columnId: 2,
        type: "TASK",
        title: "T",
        priority: "LOW",
      },
      user: undefined,
    } as any;
    const res = mockRes();

    await createIssue(req, res as any);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorized" });
  });

  it("assignIssue returns 400 when assigneeId is missing", async () => {
    const req = {
      params: { issueId: "4" },
      body: {},
      user: { userId: 2, role: "MEMBER" },
    } as any;
    const res = mockRes();

    await assignIssue(req, res as any);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Missing required fields!",
    });
  });
});
