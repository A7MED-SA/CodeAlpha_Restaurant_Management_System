import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma.client";
import { generateTestToken } from "./helpers";

let adminToken: string;
let mgrToken: string;
let branchId: string;
let tableId: string;
let pizzaId: string;
let burgerId: string;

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
    data: { name: "Reports Branch", address: "789 Report St", phone: "01000000003" },
  });
  branchId = branch.id;

  const table = await prisma.table.create({
    data: { branchId, tableNumber: 1, capacity: 4 },
  });
  tableId = table.id;

  const invTomato = await prisma.inventoryItem.create({
    data: { branchId, itemName: "Tomato", unit: "kg", quantityInStock: 10, reorderThreshold: 20 },
  });

  const invCheese = await prisma.inventoryItem.create({
    data: { branchId, itemName: "Cheese", unit: "kg", quantityInStock: 50, reorderThreshold: 10 },
  });

  const pizza = await prisma.menuItem.create({
    data: {
      branchId, name: "Pizza", price: 100, category: "Main",
      ingredients: {
        create: { inventoryItemId: invTomato.id, quantityUsed: 2 },
      },
    },
  });
  pizzaId = pizza.id;

  const burger = await prisma.menuItem.create({
    data: {
      branchId, name: "Burger", price: 50, category: "Main",
      ingredients: {
        create: { inventoryItemId: invCheese.id, quantityUsed: 1 },
      },
    },
  });
  burgerId = burger.id;

  adminToken = generateTestToken({ role: "SUPER_ADMIN", branchId });
  mgrToken = generateTestToken({ role: "BRANCH_MANAGER", branchId });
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

describe("GET /api/v1/reports/daily-sales", () => {
  it("should return 0 values when no PAID orders exist", async () => {
    const res = await request(app)
      .get("/api/v1/reports/daily-sales")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);
    expect(res.body.data.totalSales).toBe(0);
    expect(res.body.data.orderCount).toBe(0);
    expect(res.body.data.averageOrderValue).toBe(0);
  });

  it("should return correct sum for PAID orders today", async () => {
    await prisma.order.create({
      data: {
        branchId, tableId, status: "PAID", totalAmount: 150,
        items: { create: { menuItemId: pizzaId, quantity: 1, unitPrice: 100 } },
      },
    });
    await prisma.order.create({
      data: {
        branchId, tableId, status: "PAID", totalAmount: 50,
        items: { create: { menuItemId: burgerId, quantity: 1, unitPrice: 50 } },
      },
    });

    const res = await request(app)
      .get("/api/v1/reports/daily-sales")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);
    expect(res.body.data.totalSales).toBe(200);
    expect(res.body.data.orderCount).toBe(2);
    expect(res.body.data.averageOrderValue).toBe(100);
  });
});

describe("GET /api/v1/reports/top-items", () => {
  it("should return items sorted by quantity descending", async () => {
    const order = await prisma.order.create({
      data: {
        branchId, tableId, status: "PAID", totalAmount: 350,
        items: {
          create: [
            { menuItemId: pizzaId, quantity: 5, unitPrice: 100 },
            { menuItemId: burgerId, quantity: 3, unitPrice: 50 },
          ],
        },
      },
    });

    const res = await request(app)
      .get("/api/v1/reports/top-items")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId, range: "90d" });

    expect(res.status).toBe(200);
    expect(res.body.data[0].menuItemName).toBe("Pizza");
    expect(res.body.data[0].totalQuantitySold).toBe(5);
    expect(res.body.data[1].menuItemName).toBe("Burger");
    expect(res.body.data[1].totalQuantitySold).toBe(3);
  });
});

describe("GET /api/v1/reports/stock-alerts", () => {
  it("should show only items below reorder threshold", async () => {
    const res = await request(app)
      .get("/api/v1/reports/stock-alerts")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].itemName).toBe("Tomato");
    expect(res.body.data[0].quantityInStock).toBe(10);
    expect(res.body.data[0].reorderThreshold).toBe(20);
  });
});

describe("GET /api/v1/reports/branches-comparison", () => {
  it("should reject BRANCH_MANAGER with 403", async () => {
    const res = await request(app)
      .get("/api/v1/reports/branches-comparison")
      .set("Authorization", `Bearer ${mgrToken}`)
      .query({ startDate: "2026-01-01", endDate: "2026-12-31" });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
  });

  it("should return comparison for SUPER_ADMIN", async () => {
    await prisma.order.create({
      data: {
        branchId, tableId, status: "PAID", totalAmount: 100,
        items: { create: { menuItemId: pizzaId, quantity: 1, unitPrice: 100 } },
      },
    });

    const res = await request(app)
      .get("/api/v1/reports/branches-comparison")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ startDate: "2026-01-01", endDate: "2026-12-31" });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].branchName).toBe("Reports Branch");
    expect(res.body.data[0].totalSales).toBe(100);
    expect(res.body.data[0].orderCount).toBe(1);
  });
});
