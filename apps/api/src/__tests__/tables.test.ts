import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma.client";
import { generateTestToken } from "./helpers";

let adminToken: string;
let waiterToken: string;
let branchId: string;

beforeEach(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.table.deleteMany();
  await prisma.menuItemIngredient.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();

  const branch = await prisma.branch.create({
    data: { name: "Tables Branch", address: "123 Table St", phone: "01000000001" },
  });
  branchId = branch.id;

  adminToken = generateTestToken({ role: "SUPER_ADMIN", branchId });
  waiterToken = generateTestToken({ role: "WAITER", branchId });
});

afterAll(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.table.deleteMany();
  await prisma.menuItemIngredient.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.$disconnect();
});

describe("POST /api/v1/tables", () => {
  it("should create table → 201 with qrToken generated", async () => {
    const res = await request(app)
      .post("/api/v1/tables")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({ tableNumber: 1, capacity: 4 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tableNumber).toBe(1);
    expect(res.body.data.qrToken).toBeDefined();
    expect(res.body.data.qrToken).toHaveLength(36);
  });

  it("should reject duplicate table number in same branch → 409", async () => {
    await request(app)
      .post("/api/v1/tables")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({ tableNumber: 1, capacity: 4 });

    const res = await request(app)
      .post("/api/v1/tables")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({ tableNumber: 1, capacity: 6 });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain("already exists");
  });
});

describe("GET /api/v1/tables/:id/qrcode", () => {
  it("should return PNG buffer → 200", async () => {
    const table = await prisma.table.create({
      data: { branchId, tableNumber: 1, capacity: 4 },
    });

    const res = await request(app)
      .get(`/api/v1/tables/${table.id}/qrcode`)
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("image/png");
    expect(res.body).toBeInstanceOf(Buffer);
  }, 15000);
});

describe("PATCH /api/v1/tables/:id/status", () => {
  it("should reject OCCUPIED→AVAILABLE with active order → 400", async () => {
    const table = await prisma.table.create({
      data: { branchId, tableNumber: 1, capacity: 4, status: "OCCUPIED" },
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
      .patch(`/api/v1/tables/${table.id}/status`)
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ status: "AVAILABLE" });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("active orders");
  });

  it("should allow OCCUPIED→AVAILABLE after order PAID → 200", async () => {
    const table = await prisma.table.create({
      data: { branchId, tableNumber: 1, capacity: 4, status: "OCCUPIED" },
    });

    await prisma.order.create({
      data: {
        branchId,
        tableId: table.id,
        status: "PAID",
        totalAmount: 50,
      },
    });

    const res = await request(app)
      .patch(`/api/v1/tables/${table.id}/status`)
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ status: "AVAILABLE" });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("AVAILABLE");
  });
});
