import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";
import { generateTableQR } from "../../utils/qrGenerator";
import { CreateTableInput, UpdateTableInput } from "./schema.zod";

const FINAL_ORDER_STATUSES: ("PAID" | "CANCELLED")[] = ["PAID", "CANCELLED"];

export async function listTables(branchId: string) {
  return prisma.table.findMany({ where: { branchId } });
}

export async function createTable(data: CreateTableInput, branchId: string) {
  const existing = await prisma.table.findUnique({
    where: { branchId_tableNumber: { branchId, tableNumber: data.tableNumber } },
  });
  if (existing) {
    throw new AppError(409, `Table number ${data.tableNumber} already exists in this branch`);
  }

  return prisma.table.create({
    data: { ...data, branchId },
  });
}

export async function getQRCode(id: string, branchId: string) {
  const table = await prisma.table.findUnique({ where: { id } });
  if (!table || table.branchId !== branchId) {
    throw new AppError(404, "Table not found");
  }

  return generateTableQR(table.qrToken);
}

export async function updateTable(id: string, data: UpdateTableInput, branchId: string) {
  const table = await prisma.table.findUnique({ where: { id } });
  if (!table || table.branchId !== branchId) {
    throw new AppError(404, "Table not found");
  }

  if (data.tableNumber && data.tableNumber !== table.tableNumber) {
    const duplicate = await prisma.table.findUnique({
      where: { branchId_tableNumber: { branchId, tableNumber: data.tableNumber } },
    });
    if (duplicate) {
      throw new AppError(409, `Table number ${data.tableNumber} already exists in this branch`);
    }
  }

  return prisma.table.update({
    where: { id },
    data,
  });
}

export async function updateStatus(id: string, status: string, branchId: string) {
  const table = await prisma.table.findUnique({ where: { id } });
  if (!table || table.branchId !== branchId) {
    throw new AppError(404, "Table not found");
  }

  if (status === "AVAILABLE" && table.status !== "AVAILABLE") {
    const activeOrder = await prisma.order.findFirst({
      where: {
        tableId: id,
        status: { notIn: FINAL_ORDER_STATUSES },
      },
    });
    if (activeOrder) {
      throw new AppError(400, "Cannot set table to AVAILABLE; there are active orders for this table");
    }
  }

  return prisma.table.update({
    where: { id },
    data: { status: status as "AVAILABLE" | "OCCUPIED" | "RESERVED" },
  });
}
