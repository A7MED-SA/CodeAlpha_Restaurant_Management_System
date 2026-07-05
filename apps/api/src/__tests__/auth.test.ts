import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma.client";
import { generateTestToken } from "./helpers";

let adminToken: string;
let branchId: string;

beforeAll(async () => {
  const branch = await prisma.branch.create({
    data: { name: "Test Branch", address: "123 Street", phone: "01000000000" },
  });
  branchId = branch.id;

  adminToken = generateTestToken({ role: "SUPER_ADMIN" });
});

beforeEach(async () => {
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.$disconnect();
});

describe("POST /api/v1/auth/register", () => {
  it("should register a new user and return 201", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Test Manager",
        email: "manager@test.com",
        password: "password123",
        role: "BRANCH_MANAGER",
        branchId,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("manager@test.com");
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
  });
});

describe("POST /api/v1/auth/login", () => {
  it("should return 200 with tokens on valid credentials", async () => {
    await request(app)
      .post("/api/v1/auth/register")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "User",
        email: "user@test.com",
        password: "password123",
        role: "BRANCH_MANAGER",
        branchId,
      });

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "user@test.com", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it("should return 401 with generic message on wrong password", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "nonexistent@test.com", password: "wrong" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });
});

describe("Protected routes", () => {
  it("should return 401 without token", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "X",
      email: "x@test.com",
      password: "password123",
      role: "WAITER",
    });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
  });

  it("should return 403 with insufficient role", async () => {
    const waiterToken = generateTestToken({ role: "WAITER", branchId });

    const res = await request(app)
      .post("/api/v1/auth/register")
      .set("Authorization", `Bearer ${waiterToken}`)
      .send({
        name: "Another",
        email: "another@test.com",
        password: "password123",
        role: "WAITER",
        branchId,
      });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
  });
});

describe("POST /api/v1/auth/refresh", () => {
  it("should return a new access token", async () => {
    const regRes = await request(app)
      .post("/api/v1/auth/register")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "User",
        email: "user@test.com",
        password: "password123",
        role: "BRANCH_MANAGER",
        branchId,
      });

    expect(regRes.status).toBe(201);

    const refreshToken = regRes.body.data.refreshToken;

    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", `refreshToken=${refreshToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
  });
});
