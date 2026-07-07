import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";
import { CreateOrderInput, AddItemsInput } from "./schema.zod";

const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["SERVED"],
  SERVED: ["PAID"],
  PAID: [],
  CANCELLED: [],
};

export function isValidTransition(
  current: string,
  next: string,
  role?: UserRole,
): boolean {
  const allowed = VALID_TRANSITIONS[current];
  if (!allowed) return false;
  if (!allowed.includes(next)) return false;
  if (next === "CANCELLED" && current === "PREPARING") {
    return role === "BRANCH_MANAGER" || role === "SUPER_ADMIN";
  }
  return true;
}

interface ItemDeduction {
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
  total: number;
}

interface LowStockInfo {
  itemName: string;
  quantityInStock: number;
  threshold: number;
  branchId: string;
}

async function deductInventory(
  tx: Prisma.TransactionClient,
  items: { menuItemId: string; quantity: number; notes?: string }[],
  branchId: string,
): Promise<{ deductions: ItemDeduction[]; grandTotal: number; lowStockItems: LowStockInfo[] }> {
  const deductions: ItemDeduction[] = [];
  const lowStockItems: LowStockInfo[] = [];
  let grandTotal = 0;

  for (const item of items) {
    const menuItem = await tx.menuItem.findUnique({
      where: { id: item.menuItemId },
      include: {
        ingredients: {
          include: { inventoryItem: true },
        },
      },
    });

    if (!menuItem || menuItem.branchId !== branchId) {
      throw new AppError(400, `Item ${item.menuItemId} not found in this branch`);
    }
    if (!menuItem.isAvailable) {
      throw new AppError(400, `Item ${menuItem.name} is currently unavailable`);
    }

    for (const ingredient of menuItem.ingredients) {
      const required = Number(ingredient.quantityUsed) * item.quantity;
      if (Number(ingredient.inventoryItem.quantityInStock) < required) {
        throw new AppError(
          409,
          `Insufficient stock: ${ingredient.inventoryItem.itemName}`,
        );
      }
      const newStock = Number(ingredient.inventoryItem.quantityInStock) - required;
      await tx.inventoryItem.update({
        where: { id: ingredient.inventoryItemId },
        data: { quantityInStock: { decrement: required } },
      });

      if (newStock < Number(ingredient.inventoryItem.reorderThreshold)) {
        lowStockItems.push({
          itemName: ingredient.inventoryItem.itemName,
          quantityInStock: newStock,
          threshold: Number(ingredient.inventoryItem.reorderThreshold),
          branchId,
        });
      }
    }

    const unitPrice = Number(menuItem.price);
    const total = unitPrice * item.quantity;
    grandTotal += total;

    deductions.push({
      menuItemId: menuItem.id,
      quantity: item.quantity,
      unitPrice,
      notes: item.notes,
      total,
    });
  }

  return { deductions, grandTotal, lowStockItems };
}

export async function createOrder(
  branchId: string,
  data: CreateOrderInput,
  waiterId?: string,
) {
  const table = await prisma.table.findUnique({ where: { id: data.tableId } });
  if (!table || table.branchId !== branchId) {
    throw new AppError(404, "Table not found");
  }

  return prisma.$transaction(
    async (tx) => {
      const { deductions, grandTotal, lowStockItems } = await deductInventory(tx, data.items, branchId);

      const order = await tx.order.create({
        data: {
          branchId,
          tableId: data.tableId,
          waiterId: waiterId ?? null,
          totalAmount: grandTotal,
          status: "PENDING",
          items: {
            create: deductions.map((d) => ({
              menuItemId: d.menuItemId,
              quantity: d.quantity,
              unitPrice: d.unitPrice,
              notes: d.notes,
            })),
          },
        },
        include: {
          items: { include: { menuItem: { select: { name: true } } } },
          table: { select: { tableNumber: true } },
        },
      });

      await tx.table.update({
        where: { id: data.tableId },
        data: { status: "OCCUPIED" },
      });

      return { order, lowStockItems };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function listOrders(branchId: string, statusFilter?: string) {
  return prisma.order.findMany({
    where: {
      branchId,
      ...(statusFilter ? { status: statusFilter as any } : {}),
    },
    include: { items: { include: { menuItem: { select: { name: true } } } }, table: { select: { tableNumber: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrder(id: string, branchId: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: { menuItem: { select: { id: true, name: true, price: true } } },
      },
      table: { select: { tableNumber: true } },
    },
  });

  if (!order || order.branchId !== branchId) {
    throw new AppError(404, "Order not found");
  }

  return order;
}

export async function updateOrderStatus(
  id: string,
  newStatus: string,
  role: UserRole,
  branchId: string,
) {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.branchId !== branchId) {
    throw new AppError(404, "Order not found");
  }

  if (!isValidTransition(order.status, newStatus, role)) {
    throw new AppError(422, `Cannot transition from ${order.status} to ${newStatus}`);
  }

  return prisma.order.update({
    where: { id },
    data: {
      status: newStatus as any,
      ...(newStatus === "PAID" ? { paymentStatus: "PAID" } : {}),
    },
    include: { table: { select: { tableNumber: true } } },
  });
}

export async function addItemsToOrder(
  orderId: string,
  data: AddItemsInput,
  branchId: string,
) {
  return prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order || order.branchId !== branchId) {
        throw new AppError(404, "Order not found");
      }
      if (order.status === "PAID" || order.status === "CANCELLED") {
        throw new AppError(400, `Cannot modify an order that is ${order.status}`);
      }

      const { deductions, grandTotal } = await deductInventory(tx, data.items, branchId);

      const newTotal = Number(order.totalAmount) + grandTotal;

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          totalAmount: newTotal,
          items: {
            create: deductions.map((d) => ({
              menuItemId: d.menuItemId,
              quantity: d.quantity,
              unitPrice: d.unitPrice,
              notes: d.notes,
            })),
          },
        },
        include: { items: true },
      });

      return updated;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function cancelOrder(id: string, role: UserRole, branchId: string) {
  return prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              menuItem: {
                include: {
                  ingredients: { include: { inventoryItem: true } },
                },
              },
            },
          },
        },
      });

      if (!order || order.branchId !== branchId) {
        throw new AppError(404, "Order not found");
      }

      if (!isValidTransition(order.status, "CANCELLED", role)) {
        throw new AppError(422, `Cannot cancel an order that is ${order.status}`);
      }

      for (const orderItem of order.items) {
        for (const ingredient of orderItem.menuItem.ingredients) {
          const restoreQty = Number(ingredient.quantityUsed) * orderItem.quantity;
          await tx.inventoryItem.update({
            where: { id: ingredient.inventoryItemId },
            data: { quantityInStock: { increment: restoreQty } },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}
