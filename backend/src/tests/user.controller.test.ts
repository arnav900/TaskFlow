import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

jest.mock("../config/db", () => ({
  __esModule: true,
  default: mockPrisma,
}));

import {
  getUserProfile,
  updateUserProfile,
} from "../controllers/user.controller";

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe("user controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("getUserProfile returns 401 when unauthenticated", async () => {
    const req = { user: undefined } as any;
    const res = mockRes();

    await getUserProfile(req, res as any);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorized" });
  });

  it("updateUserProfile returns 400 on username conflict", async () => {
    const req = {
      user: { userId: 2 },
      body: { name: "A", username: "taken", avatarUrl: "url" },
    } as any;
    const res = mockRes();

    mockPrisma.user.findFirst.mockImplementation(async () => ({
      id: 9,
      username: "taken",
    }));

    await updateUserProfile(req, res as any);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Username or email already in use",
    });
  });
});
