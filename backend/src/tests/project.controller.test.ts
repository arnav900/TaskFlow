import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockPrisma = {
  projectMembership: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  project: {
    create: jest.fn(),
    update: jest.fn(),
  },
};

jest.mock("../config/db", () => ({
  __esModule: true,
  default: mockPrisma,
}));

import {
  addProjectMember,
  createUserProject,
  updateProject,
} from "../controllers/project.controller";

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe("project controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("createUserProject returns 400 when name is missing", async () => {
    const req = {
      body: { description: "Desc" },
      user: { userId: 1, role: "ADMIN" },
    } as any;
    const res = mockRes();

    await createUserProject(req, res as any);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Please add a name to your project",
    });
  });

  it("createUserProject returns 403 for non-global-admin", async () => {
    const req = {
      body: { name: "New Project", description: "Desc" },
      user: { userId: 1, role: "STANDARD_USER" },
    } as any;
    const res = mockRes();

    await createUserProject(req, res as any);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      message: "Only global admins can create projects",
    });
    expect(mockPrisma.project.create).not.toHaveBeenCalled();
  });

  it("createUserProject creates project for global admin", async () => {
    const req = {
      body: { name: "New Project", description: "Desc" },
      user: { userId: 1, role: "ADMIN" },
    } as any;
    const res = mockRes();

    mockPrisma.project.create.mockImplementation(async () => ({
      id: 100,
      name: "New Project",
      description: "Desc",
    }));

    await createUserProject(req, res as any);

    expect(mockPrisma.project.create).toHaveBeenCalledWith({
      data: {
        name: "New Project",
        description: "Desc",
        memberships: {
          create: {
            userId: 1,
            projectRole: "ADMIN",
          },
        },
      },
    });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it("addProjectMember returns 400 for invalid project role", async () => {
    const req = {
      params: { projectId: "1" },
      body: { memberId: 2, role: "OWNER" },
      user: { userId: 1, role: "ADMIN" },
    } as any;
    const res = mockRes();

    await addProjectMember(req, res as any);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid project role" });
  });

  it("addProjectMember allows global admin without project membership", async () => {
    const req = {
      params: { projectId: "1" },
      body: { memberId: 2, role: "MEMBER" },
      user: { userId: 1, role: "ADMIN" },
    } as any;
    const res = mockRes();

    mockPrisma.projectMembership.findUnique
      .mockImplementationOnce(async () => null)
      .mockImplementationOnce(async () => null);
    mockPrisma.projectMembership.create.mockImplementation(async () => ({
      userId: 2,
      projectId: 1,
      projectRole: "MEMBER",
      user: { id: 2, name: "Test User", username: "tester", avatarUrl: null },
    }));

    await addProjectMember(req, res as any);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Member added successfully",
      member: expect.objectContaining({
        userId: 2,
        projectId: 1,
        projectRole: "MEMBER",
      }),
    });
  });

  it("updateProject returns 403 when user is not a member", async () => {
    const req = {
      params: { projectId: "3" },
      body: { name: "Updated", description: "D" },
      user: { userId: 10, role: "MEMBER" },
    } as any;
    const res = mockRes();

    mockPrisma.projectMembership.findUnique.mockImplementation(
      async () => null,
    );

    await updateProject(req, res as any);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      message: "You are not a member of this project",
    });
  });
});
