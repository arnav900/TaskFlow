import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockPrisma = {
  issue: {
    findUnique: jest.fn(),
  },
  board: {
    findUnique: jest.fn(),
  },
  projectMembership: {
    findUnique: jest.fn(),
  },
};

jest.mock("../config/db", () => ({
  __esModule: true,
  default: mockPrisma,
}));

import { createComment, getComments } from "../controllers/comment.controller";

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe("comment controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("createComment returns 400 when rawText is empty", async () => {
    const req = {
      params: { issueId: "10" },
      body: { rawText: "   " },
      user: { userId: 1, role: "MEMBER" },
    } as any;
    const res = mockRes();

    await createComment(req, res as any);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Comment text is required",
    });
  });

  it("getComments returns 403 for non-members", async () => {
    const req = {
      params: { issueId: "10" },
      user: { userId: 1, role: "MEMBER" },
    } as any;
    const res = mockRes();

    mockPrisma.issue.findUnique.mockImplementation(async () => ({
      id: 10,
      boardId: 100,
    }));
    mockPrisma.board.findUnique.mockImplementation(async () => ({
      projectId: 200,
    }));
    mockPrisma.projectMembership.findUnique.mockImplementation(
      async () => null,
    );

    await getComments(req, res as any);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      message: "Forbidden: You are not a member of this project.",
    });
  });
});
