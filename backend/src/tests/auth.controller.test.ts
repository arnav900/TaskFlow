import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockPrisma = {
  user: {
    findFirst: jest.fn(),
    create: jest.fn(),
    findUnique: jest.fn(),
  },
  refreshToken: {
    create: jest.fn(),
    findUnique: jest.fn(),
    deleteMany: jest.fn(),
  },
};

jest.mock("../config/db", () => ({
  __esModule: true,
  default: mockPrisma,
}));

jest.mock("bcrypt", () => ({
  __esModule: true,
  default: {
    hash: jest.fn(),
    compare: jest.fn(),
  },
}));

jest.mock("jsonwebtoken", () => ({
  __esModule: true,
  default: {
    sign: jest.fn(),
    verify: jest.fn(),
  },
}));

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import {
  loginUser,
  refreshToken,
  regUser,
} from "../controllers/auth.controller";

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis(),
  };
}

describe("auth controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("regUser returns 400 when required fields are missing", async () => {
    const req = { body: { name: "" } } as unknown as Request;
    const res = mockRes();

    await regUser(req, res as unknown as Response);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "All fields are required",
    });
  });

  it("loginUser sets cookies and returns 200 on valid credentials", async () => {
    const req = {
      body: { email: "a@b.com", password: "secret" },
    } as unknown as Request;
    const res = mockRes();

    mockPrisma.user.findUnique.mockImplementation(async () => ({
      id: 1,
      email: "a@b.com",
      passwordHash: "hashed",
      globalRole: "USER",
    }));
    (bcrypt.compare as jest.Mock).mockImplementation(async () => true);
    (jwt.sign as jest.Mock)
      .mockReturnValueOnce("access-token")
      .mockReturnValueOnce("refresh-token");
    mockPrisma.refreshToken.create.mockImplementation(async () => ({ id: 1 }));

    await loginUser(req, res as unknown as Response);

    expect(res.cookie).toHaveBeenCalledTimes(2);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Logged in successfully",
    });
  });

  it("refreshToken returns 401 when refresh cookie is missing", async () => {
    const req = { cookies: {} } as unknown as Request;
    const res = mockRes();

    await refreshToken(req, res as unknown as Response);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "No token provided" });
  });
});
