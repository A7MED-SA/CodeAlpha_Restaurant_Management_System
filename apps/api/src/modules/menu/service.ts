import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";
import { CreateMenuItemInput, UpdateMenuItemInput } from "./schema.zod";

export async function listMenu(branchId: string) {
  return prisma.menuItem.findMany({
    where: { branchId },
    include: {
      ingredients: {
        include: {
          inventoryItem: {
            select: { id: true, itemName: true, unit: true },
          },
        },
      },
    },
  });
}

export async function getPublicMenu(qrToken: string) {
  const table = await prisma.table.findUnique({
    where: { qrToken },
    include: { branch: { select: { name: true } } },
  });
  if (!table) {
    throw new AppError(404, "Table not found");
  }

  const items = await prisma.menuItem.findMany({
    where: { branchId: table.branchId, isAvailable: true },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      category: true,
      imageUrl: true,
      isAvailable: true,
    },
    orderBy: { category: "asc" },
  });

  const categories = [...new Set(items.map((i) => i.category))];

  return {
    branchName: table.branch.name,
    tableName: table.tableNumber.toString(),
    categories,
    items: items.map((item) => ({ ...item, price: Number(item.price) })),
  };
}

async function validateIngredients(
  ingredients: { inventoryItemId: string; quantityUsed: number }[],
  branchId: string,
) {
  const ids = ingredients.map((i) => i.inventoryItemId);
  const found = await prisma.inventoryItem.findMany({
    where: { id: { in: ids }, branchId },
    select: { id: true },
  });

  const foundIds = new Set(found.map((f) => f.id));
  for (const ingredient of ingredients) {
    if (!foundIds.has(ingredient.inventoryItemId)) {
      throw new AppError(400, `Inventory item ${ingredient.inventoryItemId} not found in this branch`);
    }
  }
}

export async function createItem(data: CreateMenuItemInput, branchId: string) {
  const existing = await prisma.menuItem.findFirst({
    where: { name: data.name, branchId },
  });
  if (existing) {
    throw new AppError(409, "Menu item already exists in this branch");
  }

  await validateIngredients(data.ingredients, branchId);

  return prisma.$transaction(async (tx) => {
    const menuItem = await tx.menuItem.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        price: data.price,
        category: data.category,
        imageUrl: data.imageUrl ?? null,
        branchId,
      },
    });

    for (const ing of data.ingredients) {
      await tx.menuItemIngredient.create({
        data: {
          menuItemId: menuItem.id,
          inventoryItemId: ing.inventoryItemId,
          quantityUsed: ing.quantityUsed,
        },
      });
    }

    return tx.menuItem.findUnique({
      where: { id: menuItem.id },
      include: {
        ingredients: {
          include: {
            inventoryItem: {
              select: { id: true, itemName: true, unit: true },
            },
          },
        },
      },
    });
  });
}

export async function updateItem(id: string, data: UpdateMenuItemInput, branchId: string) {
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) {
    throw new AppError(404, "Menu item not found");
  }
  if (item.branchId !== branchId) {
    throw new AppError(404, "Menu item not found");
  }

  if (data.name) {
    const duplicate = await prisma.menuItem.findFirst({
      where: { name: data.name, branchId, id: { not: id } },
    });
    if (duplicate) {
      throw new AppError(409, "Menu item already exists in this branch");
    }
  }

  if (data.ingredients) {
    await validateIngredients(data.ingredients, branchId);
  }

  return prisma.$transaction(async (tx) => {
    if (data.ingredients) {
      await tx.menuItemIngredient.deleteMany({ where: { menuItemId: id } });

      for (const ing of data.ingredients) {
        await tx.menuItemIngredient.create({
          data: {
            menuItemId: id,
            inventoryItemId: ing.inventoryItemId,
            quantityUsed: ing.quantityUsed,
          },
        });
      }
    }

    return tx.menuItem.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description ?? null }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.category && { category: data.category }),
        ...(data.isAvailable !== undefined && { isAvailable: data.isAvailable }),
        ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl ?? null }),
      },
      include: {
        ingredients: {
          include: {
            inventoryItem: {
              select: { id: true, itemName: true, unit: true },
            },
          },
        },
      },
    });
  });
}

export async function deleteItem(id: string, branchId: string) {
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) {
    throw new AppError(404, "Menu item not found");
  }
  if (item.branchId !== branchId) {
    throw new AppError(404, "Menu item not found");
  }

  const orderCount = await prisma.orderItem.count({ where: { menuItemId: id } });
  if (orderCount > 0) {
    throw new AppError(400, "Cannot delete menu item with existing orders. Use soft delete.");
  }

  await prisma.menuItem.update({
    where: { id },
    data: { isAvailable: false },
  });
}
