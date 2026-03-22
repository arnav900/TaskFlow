import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Response } from "express";
import type { AuthRequest } from "../middleware/auth.middleware";

const mockPrisma = {
  projectMembership: {
    findUnique: jest.fn(),
  },
  board: {
    create: jest.fn(),
    findUnique: jest.fn(),
  },
};

jest.mock("../config/db", () => ({
  __esModule: true,
  default: mockPrisma,
}));

import { createBoard, getBoard } from "../controllers/board.controller";

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe("board controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("createBoard returns 401 for unauthenticated requests", async () => {
    const req = {
      params: { projectId: "1" },
      body: { name: "Sprint Board" },
      user: undefined,
    } as unknown as AuthRequest;
    const res = mockRes();

    await createBoard(req, res as unknown as Response);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Unauthorised: Please login!",
    });
  });

  it("getBoard returns board and role for project member", async () => {
    const req = {
      params: { projectId: "1", boardId: "9" },
      user: { userId: 7, role: "MEMBER" },
    } as unknown as AuthRequest;
    const res = mockRes();

    (mockPrisma.projectMembership.findUnique as jest.Mock).mockImplementation(
      async () => ({
        projectRole: "ADMIN",
      }),
    );
    (mockPrisma.board.findUnique as jest.Mock).mockImplementation(async () => ({
      id: 9,
      name: "Board",
    }));

    await getBoard(req, res as unknown as Response);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      board: { id: 9, name: "Board" },
      role: "ADMIN",
      globalRole: "MEMBER",
    });
  });

  it("createBoard allows global admin without project membership", async () => {
    const req = {
      params: { projectId: "1" },
      body: { name: "Ops Board" },
      user: { userId: 99, role: "ADMIN" },
    } as unknown as AuthRequest;
    const res = mockRes();

    (mockPrisma.projectMembership.findUnique as jest.Mock).mockImplementation(
      async () => null,
    );
    (mockPrisma.board.create as jest.Mock).mockImplementation(async () => ({
      id: 12,
      name: "Ops Board",
      projectId: 1,
    }));

    await createBoard(req, res as unknown as Response);

    expect(mockPrisma.board.create).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      id: 12,
      name: "Ops Board",
      projectId: 1,
    });
  });
});
