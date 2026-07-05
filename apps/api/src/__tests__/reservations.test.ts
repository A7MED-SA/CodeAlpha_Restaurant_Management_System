import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma.client";
import { generateTestToken } from "./helpers";

let adminToken: string;
let waiterToken: string;
let branchId: string;
let tableId: string;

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
    data: { name: "Reservations Branch", address: "456 Reservation St", phone: "01000000002" },
  });
  branchId = branch.id;

  const table = await prisma.table.create({
    data: { branchId, tableNumber: 1, capacity: 4 },
  });
  tableId = table.id;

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

function futureDate(minutesFromNow: number): Date {
  return new Date(Date.now() + minutesFromNow * 60_000);
}

describe("POST /api/v1/reservations", () => {
  it("should create reservation → 201", async () => {
    const res = await request(app)
      .post("/api/v1/reservations")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({
        tableId,
        customerName: "Ahmed",
        phoneNumber: "01012345678",
        numberOfGuests: 3,
        reservationDate: futureDate(180).toISOString(),
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.customerName).toBe("Ahmed");
    expect(res.body.data.status).toBe("CONFIRMED");
  });

  it("should reject two reservations 30 min apart → 409", async () => {
    const baseTime = futureDate(240);

    await request(app)
      .post("/api/v1/reservations")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({
        tableId,
        customerName: "First",
        phoneNumber: "01012345678",
        numberOfGuests: 2,
        reservationDate: baseTime.toISOString(),
      });

    const closeTime = new Date(baseTime.getTime() + 30 * 60_000);

    const res = await request(app)
      .post("/api/v1/reservations")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({
        tableId,
        customerName: "Second",
        phoneNumber: "01012345678",
        numberOfGuests: 2,
        reservationDate: closeTime.toISOString(),
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Table is already reserved during this time");
  });

  it("should allow two reservations 3 hours apart → both succeed", async () => {
    const firstTime = futureDate(300);
    const secondTime = new Date(firstTime.getTime() + 180 * 60_000);

    const res1 = await request(app)
      .post("/api/v1/reservations")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({
        tableId,
        customerName: "First",
        phoneNumber: "01012345678",
        numberOfGuests: 2,
        reservationDate: firstTime.toISOString(),
      });

    expect(res1.status).toBe(201);

    const res2 = await request(app)
      .post("/api/v1/reservations")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({
        tableId,
        customerName: "Second",
        phoneNumber: "01012345678",
        numberOfGuests: 2,
        reservationDate: secondTime.toISOString(),
      });

    expect(res2.status).toBe(201);
  });

  it("should reject reservation exceeding capacity → 400", async () => {
    const res = await request(app)
      .post("/api/v1/reservations")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId })
      .send({
        tableId,
        customerName: "Large Group",
        phoneNumber: "01012345678",
        numberOfGuests: 6,
        reservationDate: futureDate(180).toISOString(),
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("capacity");
  });
});

describe("PUT /api/v1/reservations/:id/cancel", () => {
  it("should cancel CONFIRMED reservation → 200", async () => {
    const reservation = await prisma.reservation.create({
      data: {
        branchId,
        tableId,
        customerName: "Test",
        phoneNumber: "01012345678",
        numberOfGuests: 2,
        reservationDate: futureDate(300),
      },
    });

    const res = await request(app)
      .put(`/api/v1/reservations/${reservation.id}/cancel`)
      .set("Authorization", `Bearer ${waiterToken}`)
      .query({ branchId });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("CANCELLED");
  });

  it("should reject cancelling already CANCELLED reservation → 400", async () => {
    const reservation = await prisma.reservation.create({
      data: {
        branchId,
        tableId,
        customerName: "Test",
        phoneNumber: "01012345678",
        numberOfGuests: 2,
        reservationDate: futureDate(300),
        status: "CANCELLED",
      },
    });

    const res = await request(app)
      .put(`/api/v1/reservations/${reservation.id}/cancel`)
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ branchId });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Reservation is already cancelled");
  });
});
