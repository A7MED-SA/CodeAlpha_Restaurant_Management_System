import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma.client";
import { generateTestToken } from "./helpers";
import { isValidTransition } from "../modules/orders/service";

let adminToken: string;
let waiterToken: string;
let kitchenToken: string;
let managerToken: string;
let branchId: string;
let tableId: string;
let menuItemId: string;
let inventoryItemId: string;

async function cleanDb() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.table.deleteMany();
  await prisma.menuItemIngredient.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
}

beforeEach(async () => {
  await cleanDb();

  const branch = await prisma.branch.create({
    data: { name: "Orders Branch", address: "1 Order St", phone: "01000000001" },
  });
  branchId = branch.id;

  const table = await prisma.table.create({
    data: { branchId, tableNumber: 1, capacity: 4 },
  });
  tableId = table.id;

  inventoryItemId = (
    await prisma.inventoryItem.create({
      data: { branchId, itemName: "Flour", unit: "kg", quantityInStock: 10, reorderThreshold: 1 },
    })
  ).id;

  menuItemId = (
    await prisma.menuItem.create({
      data: { branchId, name: "Pizza", price: 25, category: "Main", isAvailable: true },
    })
  ).id;

  await prisma.menuItemIngredient.create({
    data: { menuItemId, inventoryItemId, quantityUsed: 2 },
  });

  adminToken = generateTestToken({ role: "SUPER_ADMIN", branchId });
  waiterToken = generateTestToken({ role: "WAITER", branchId });
  kitchenToken = generateTestToken({ role: "KITCHEN", branchId });
  managerToken = generateTestToken({ role: "BRANCH_MANAGER", branchId });
});

afterAll(async () => {
  await cleanDb();
  await prisma.$disconnect();
});

describe("isValidTransition — unit tests", () => {
  it("should reject invalid transition → 422", () => {
    expect(isValidTransition("PENDING", "SERVED")).toBe(false);
    expect(isValidTransition("READY", "PENDING")).toBe(false);
    expect(isValidTransition("PAID", "CANCELLED")).toBe(false);
  });

  it("should allow every valid transition", () => {
    expect(isValidTransition("PENDING", "PREPARING")).toBe(true);
    expect(isValidTransition("PENDING", "CANCELLED")).toBe(true);
    expect(isValidTransition("PREPARING", "READY")).toBe(true);
    expect(isValidTransition("READY", "SERVED")).toBe(true);
    expect(isValidTransition("SERVED", "PAID")).toBe(true);
  });

  it("should allow PREPARING→CANCELLED for manager only", () => {
    expect(isValidTransition("PREPARING", "CANCELLED", "BRANCH_MANAGER")).toBe(true);
    expect(isValidTransition("PREPARING", "CANCELLED", "SUPER_ADMIN")).toBe(true);
    expect(isValidTransition("PREPARING", "CANCELLED", "WAITER")).toBe(false);
    expect(isValidTransition("PREPARING", "CANCELLED", "KITCHEN")).toBe(false);
  });
});

describe("POST /api/v1/orders", () => {
  it("should create order → 201 + stock deducted", async () => {
    const res = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ tableId, items: [{ menuItemId, quantity: 2 }] });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("PENDING");
    expect(res.body.data.tableId).toBe(tableId);

    const stock = await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
    expect(Number(stock!.quantityInStock)).toBe(6);
  });

  it("should handle concurrent orders for limited stock → 1 success, 1 failure", async () => {
    await prisma.inventoryItem.update({
      where: { id: inventoryItemId },
      data: { quantityInStock: 2 },
    });

    const results = await Promise.allSettled([
      request(app)
        .post("/api/v1/orders")
        .set("Authorization", `Bearer ${waiterToken}`)
        .query({ branchId })
        .send({ tableId, items: [{ menuItemId, quantity: 1 }] }),
      request(app)
        .post("/api/v1/orders")
        .set("Authorization", `Bearer ${waiterToken}`)
        .query({ branchId })
        .send({ tableId: await createSecondTable(), items: [{ menuItemId, quantity: 1 }] }),
    ]);

    const successes = results.filter((r) => r.status === "fulfilled" && r.value.status === 201).length;
    const failures = results.filter((r) => r.status === "fulfilled" && (r.value.status === 409 || r.value.status === 500)).length;

    expect(successes).toBe(1);
    expect(failures).toBe(1);
  });

  it("should roll back fully on failure — no partial stock deduction", async () => {
    const otherBranch = await prisma.branch.create({
      data: { name: "Other Branch", address: "999 Other St", phone: "01000000999" },
    });
    const foreignInventory = await prisma.inventoryItem.create({
      data: { branchId: otherBranch.id, itemName: "Wrong Flour", unit: "kg", quantityInStock: 10, reorderThreshold: 1 },
    });
    const foreignItem = await prisma.menuItem.create({
      data: { branchId: otherBranch.id, name: "Foreign Pizza", price: 25, category: "Main" },
    });
    await prisma.menuItemIngredient.create({
      data: { menuItemId: foreignItem.id, inventoryItemId: foreignInventory.id, quantityUsed: 1 },
    });

    const res = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({
        tableId,
        items: [
          { menuItemId, quantity: 1 },
          { menuItemId: foreignItem.id, quantity: 1 },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("not found in this branch");

    const stock = await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
    expect(Number(stock!.quantityInStock)).toBe(10);
  });
});

describe("PUT /api/v1/orders/:id/status", () => {
  it("should walk through the full valid transition chain", async () => {
    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ tableId, items: [{ menuItemId, quantity: 1 }] });

    const orderId = orderRes.body.data.id;

    const transitions = ["PREPARING", "READY", "SERVED", "PAID"] as const;
    const roles = [kitchenToken, kitchenToken, waiterToken, waiterToken];

    for (let i = 0; i < transitions.length; i++) {
      const res = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set("Authorization", `Bearer ${roles[i]}`)
        .query({ branchId })
        .send({ status: transitions[i] });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(transitions[i]);
    }
  });
});

describe("POST /api/v1/orders/:id/items", () => {
  it("should add items to existing order → stock deducted", async () => {
    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ tableId, items: [{ menuItemId, quantity: 1 }] });

    const orderId = orderRes.body.data.id;
    expect(Number((await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } }))!.quantityInStock)).toBe(8);

    const res = await request(app)
      .post(`/api/v1/orders/${orderId}/items`)
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ items: [{ menuItemId, quantity: 2 }] });

    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(2);

    const stock = await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
    expect(Number(stock!.quantityInStock)).toBe(4);
  });
});

describe("DELETE /api/v1/orders/:id", () => {
  it("should cancel order → stock restored", async () => {
    await prisma.inventoryItem.update({
      where: { id: inventoryItemId },
      data: { quantityInStock: 5 },
    });

    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ tableId, items: [{ menuItemId, quantity: 2 }] });

    const orderId = orderRes.body.data.id;
    expect(Number((await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } }))!.quantityInStock)).toBe(1);

    const res = await request(app)
      .delete(`/api/v1/orders/${orderId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);

    const stock = await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
    expect(Number(stock!.quantityInStock)).toBe(5);
  });
});

describe("Role enforcement", () => {
  it("should allow kitchen to only set PREPARING→READY", async () => {
    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ tableId, items: [{ menuItemId, quantity: 1 }] });

    const orderId = orderRes.body.data.id;

    const res = await request(app)
      .put(`/api/v1/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${kitchenToken}`)
      .query({ branchId })
      .send({ status: "PREPARING" });

    expect(res.status).toBe(200);

    const badRes = await request(app)
      .put(`/api/v1/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${kitchenToken}`)
      .query({ branchId })
      .send({ status: "SERVED" });

    expect(badRes.status).toBe(422);
  });

  it("should reject waiter cancelling PREPARING order", async () => {
    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId })
      .send({ tableId, items: [{ menuItemId, quantity: 1 }] });

    const orderId = orderRes.body.data.id;

    await request(app)
      .put(`/api/v1/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${kitchenToken}`)
      .query({ branchId })
      .send({ status: "PREPARING" });

    const res = await request(app)
      .delete(`/api/v1/orders/${orderId}`)
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId });

    expect(res.status).toBe(403);
  });
});

async function createSecondTable() {
  const table = await prisma.table.create({
    data: { branchId, tableNumber: 2, capacity: 4 },
  });
  return table.id;
}
