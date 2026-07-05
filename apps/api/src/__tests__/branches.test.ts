import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma.client";
import { generateTestToken } from "./helpers";

let superAdminToken: string;
let managerToken: string;
let branchId: string;
let otherBranchId: string;

beforeAll(async () => {
  superAdminToken = generateTestToken({ role: "SUPER_ADMIN" });
});

beforeEach(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.table.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();

  const branch = await prisma.branch.create({
    data: { name: "Main Branch", address: "123 Main St", phone: "01000000001" },
  });
  branchId = branch.id;

  const otherBranch = await prisma.branch.create({
    data: { name: "Other Branch", address: "456 Other St", phone: "01000000002" },
  });
  otherBranchId = otherBranch.id;

  const manager = await prisma.user.create({
    data: {
      name: "Branch Manager",
      email: "manager@test.com",
      passwordHash: "hash",
      role: "BRANCH_MANAGER",
      branchId,
    },
  });

  managerToken = generateTestToken({ id: manager.id, role: "BRANCH_MANAGER", branchId });
});

afterAll(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.table.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.$disconnect();
});

describe("POST /api/v1/branches", () => {
  it("should create a branch as SUPER_ADMIN → 201", async () => {
    const res = await request(app)
      .post("/api/v1/branches")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({ name: "New Branch", address: "789 New St", phone: "01000000003" });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("New Branch");
  });

  it("should reject branch creation by BRANCH_MANAGER → 403", async () => {
    const res = await request(app)
      .post("/api/v1/branches")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ name: "Unauthorized Branch", address: "999 No Access", phone: "01000000004" });

    expect(res.status).toBe(403);
  });
});

describe("GET /api/v1/branches/:id/summary", () => {
  it("should allow BRANCH_MANAGER to view own branch summary → 200", async () => {
    const res = await request(app)
      .get(`/api/v1/branches/${branchId}/summary`)
      .set("Authorization", `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Main Branch");
  });

  it("should reject BRANCH_MANAGER viewing another branch summary → 403", async () => {
    const res = await request(app)
      .get(`/api/v1/branches/${otherBranchId}/summary`)
      .set("Authorization", `Bearer ${managerToken}`);

    expect(res.status).toBe(403);
  });
});

describe("PATCH /api/v1/branches/:id/toggle-active", () => {
  it("should return requiresConfirmation when branch has active orders → 409", async () => {
    const table = await prisma.table.create({
      data: { branchId, tableNumber: 1, capacity: 4 },
    });

    await prisma.order.create({
      data: {
        branchId,
        tableId: table.id,
        status: "PENDING",
        totalAmount: 50,
      },
    });

    const res = await request(app)
      .patch(`/api/v1/branches/${branchId}/toggle-active`)
      .set("Authorization", `Bearer ${superAdminToken}`);

    expect(res.status).toBe(409);
    expect(res.body.data.requiresConfirmation).toBe(true);
  });
});

describe("Branch-scoped user management", () => {
  it("should reject BRANCH_MANAGER creating a user with MANAGER role via auth → 403", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        name: "Wannabe Manager",
        email: "wannabe@test.com",
        password: "password123",
        role: "BRANCH_MANAGER",
        branchId,
      });

    expect(res.status).toBe(403);
  });
});
