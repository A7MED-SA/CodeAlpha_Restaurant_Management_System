import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";
import { CreateInventoryInput, UpdateInventoryInput } from "./schema.zod";

export async function listInventory(branchId: string) {
  return prisma.inventoryItem.findMany({ where: { branchId } });
}

export async function createItem(data: CreateInventoryInput, branchId: string) {
  return prisma.inventoryItem.create({
    data: {
      itemName: data.itemName,
      unit: data.unit,
      quantityInStock: data.quantityInStock,
      reorderThreshold: data.reorderThreshold,
      supplier: data.supplier ?? null,
      branchId,
    },
  });
}

export async function updateItem(id: string, data: UpdateInventoryInput, branchId: string) {
  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    throw new AppError(404, "Inventory item not found");
  }
  if (item.branchId !== branchId) {
    throw new AppError(404, "Inventory item not found");
  }

  return prisma.inventoryItem.update({
    where: { id },
    data: {
      ...(data.itemName && { itemName: data.itemName }),
      ...(data.unit && { unit: data.unit }),
      ...(data.quantityInStock !== undefined && { quantityInStock: data.quantityInStock }),
      ...(data.reorderThreshold !== undefined && { reorderThreshold: data.reorderThreshold }),
      ...(data.supplier !== undefined && { supplier: data.supplier }),
    },
  });
}

export async function getLowStockAlerts(branchId: string) {
  return prisma.inventoryItem.findMany({
    where: {
      branchId,
      quantityInStock: { lt: prisma.inventoryItem.fields.reorderThreshold },
    },
  });
}
