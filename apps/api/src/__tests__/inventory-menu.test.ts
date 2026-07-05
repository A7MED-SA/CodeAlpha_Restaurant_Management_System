import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma.client";
import { generateTestToken } from "./helpers";

let branchId: string;
let otherBranchId: string;
let managerToken: string;
let inventoryItemId: string;
let otherInventoryItemId: string;

async function cleanDb() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.menuItemIngredient.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.table.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
}

beforeEach(async () => {
  await cleanDb();

  const branch = await prisma.branch.create({
    data: { name: "Menu Branch", address: "100 Food St", phone: "01000000100" },
  });
  branchId = branch.id;

  const otherBranch = await prisma.branch.create({
    data: { name: "Other Branch", address: "200 Other St", phone: "01000000200" },
  });
  otherBranchId = otherBranch.id;

  const manager = await prisma.user.create({
    data: {
      name: "Inventory Manager",
      email: "inventory-mgr@test.com",
      passwordHash: "hash",
      role: "BRANCH_MANAGER",
      branchId,
    },
  });

  managerToken = generateTestToken({ id: manager.id, role: "BRANCH_MANAGER", branchId });

  const invItem = await prisma.inventoryItem.create({
    data: {
      itemName: "Tomato",
      unit: "kg",
      quantityInStock: 50,
      reorderThreshold: 10,
      branchId,
    },
  });
  inventoryItemId = invItem.id;

  const otherInvItem = await prisma.inventoryItem.create({
    data: {
      itemName: "Flour",
      unit: "kg",
      quantityInStock: 100,
      reorderThreshold: 20,
      branchId: otherBranchId,
    },
  });
  otherInventoryItemId = otherInvItem.id;
});

afterAll(async () => {
  await cleanDb();
  await prisma.$disconnect();
});

describe("POST /api/v1/inventory", () => {
  it("should create an inventory item → 201", async () => {
    const res = await request(app)
      .post("/api/v1/inventory")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        itemName: "Cheese",
        unit: "kg",
        quantityInStock: 30,
        reorderThreshold: 5,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.itemName).toBe("Cheese");
    expect(res.body.data.branchId).toBe(branchId);
  });
});

describe("GET /api/v1/inventory", () => {
  it("should list inventory items for the branch → 200", async () => {
    const res = await request(app)
      .get("/api/v1/inventory")
      .set("Authorization", `Bearer ${managerToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].itemName).toBe("Tomato");
  });
});

describe("PUT /api/v1/inventory/:id", () => {
  it("should update an inventory item → 200", async () => {
    const res = await request(app)
      .put(`/api/v1/inventory/${inventoryItemId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ quantityInStock: 25, reorderThreshold: 8 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Number(res.body.data.quantityInStock)).toBe(25);
  });

  it("should return 404 for unknown item", async () => {
    const res = await request(app)
      .put("/api/v1/inventory/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ quantityInStock: 10 });

    expect(res.status).toBe(404);
  });

  it("should return 404 for item from different branch", async () => {
    const res = await request(app)
      .put(`/api/v1/inventory/${otherInventoryItemId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ quantityInStock: 10 });

    expect(res.status).toBe(404);
  });
});

describe("GET /api/v1/inventory/alerts", () => {
  it("should return low stock alerts → 200", async () => {
    await prisma.inventoryItem.create({
      data: {
        branchId, itemName: "Salt", unit: "kg",
        quantityInStock: 3, reorderThreshold: 10,
      },
    });

    const res = await request(app)
      .get("/api/v1/inventory/alerts")
      .set("Authorization", `Bearer ${managerToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.some((i: { itemName: string }) => i.itemName === "Salt")).toBe(true);
  });
});

describe("POST /api/v1/menu", () => {
  it("should create a menu item with valid ingredients → 201", async () => {
    const res = await request(app)
      .post("/api/v1/menu")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        name: "Margherita Pizza",
        description: "Classic cheese and tomato",
        price: 12.99,
        category: "Pizza",
        ingredients: [{ inventoryItemId: inventoryItemId, quantityUsed: 0.5 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Margherita Pizza");
    expect(res.body.data.ingredients).toHaveLength(1);
  });

  it("should reject menu item with ingredient from different branch → 400", async () => {
    const res = await request(app)
      .post("/api/v1/menu")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        name: "Bread",
        description: "Fresh baked",
        price: 5.99,
        category: "Bakery",
        ingredients: [{ inventoryItemId: otherInventoryItemId, quantityUsed: 1 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("not found in this branch");
  });
});

describe("GET /api/v1/menu/public/:qrToken", () => {
  it("should return menu for a valid qrToken → 200", async () => {
    const table = await prisma.table.create({
      data: { branchId, tableNumber: 5, capacity: 4 },
    });

    await prisma.menuItem.create({
      data: {
        name: "Pasta",
        description: "Tasty pasta",
        price: 10.99,
        category: "Main",
        branchId,
      },
    });

    const res = await request(app).get(`/api/v1/menu/public/${table.qrToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.branchName).toBeTruthy();
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
  });

  it("should return 404 for an invalid qrToken", async () => {
    const res = await request(app).get(
      "/api/v1/menu/public/00000000-0000-0000-0000-000000000000",
    );

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Table not found");
  });
});

describe("DELETE /api/v1/menu/:id", () => {
  it("should soft-delete a menu item → isAvailable becomes false", async () => {
    const menuItem = await prisma.menuItem.create({
      data: {
        name: "Burger",
        description: "Beef burger",
        price: 8.99,
        category: "Fast Food",
        branchId,
      },
    });

    const res = await request(app)
      .delete(`/api/v1/menu/${menuItem.id}`)
      .set("Authorization", `Bearer ${managerToken}`);

    expect(res.status).toBe(204);

    const deleted = await prisma.menuItem.findUnique({ where: { id: menuItem.id } });
    expect(deleted?.isAvailable).toBe(false);
  });
});
