import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";

interface TopItemEntry {
  menuItemId: string;
  _sum: { quantity: number | null };
  _count: number;
}

function parseDateParam(dateStr?: string): { gte: Date; lt: Date } {
  if (!dateStr) {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const end = new Date(start.getTime() + 86_400_000);
    return { gte: start, lt: end };
  }

  const parts = dateStr.split("-").map(Number);
  const year = parts[0]!;
  const month = parts[1]!;
  const day = parts[2]!;
  const start = new Date(Date.UTC(year, month - 1, day));
  const end = new Date(Date.UTC(year, month - 1, day + 1));
  return { gte: start, lt: end };
}

function parseRangeParam(range: string): Date {
  const now = new Date();
  const days = range === "30d" ? 30 : range === "90d" ? 90 : 7;
  return new Date(now.getTime() - days * 86_400_000);
}

export async function getDailySales(branchId: string, dateStr?: string) {
  const { gte, lt } = parseDateParam(dateStr);

  const agg = await prisma.order.aggregate({
    where: {
      branchId,
      status: "PAID",
      createdAt: { gte, lt },
    },
    _sum: { totalAmount: true },
    _count: true,
  });

  const totalSales = Number(agg._sum.totalAmount ?? 0);
  const orderCount = agg._count;

  return {
    totalSales,
    orderCount,
    averageOrderValue: orderCount > 0 ? Math.round((totalSales / orderCount) * 100) / 100 : 0,
  };
}

export async function getTopItems(branchId: string, range: string) {
  const startDate = parseRangeParam(range);

  const grouped = (await prisma.orderItem.groupBy({
    by: ["menuItemId"],
    where: {
      order: {
        branchId,
        status: "PAID",
        createdAt: { gte: startDate },
      },
    },
    _sum: { quantity: true },
    _count: true,
    orderBy: { _sum: { quantity: "desc" } },
    take: 10,
  })) as unknown as TopItemEntry[];

  if (grouped.length === 0) return [];

  const menuItemIds = grouped.map((g) => g.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds } },
    select: { id: true, name: true, price: true },
  });

  const menuMap = new Map(menuItems.map((m) => [m.id, { name: m.name, price: Number(m.price) }]));

  return grouped.map((g) => {
    const menu = menuMap.get(g.menuItemId);
    const totalQty = g._sum.quantity ?? 0;
    return {
      menuItemId: g.menuItemId,
      menuItemName: menu?.name ?? "Unknown",
      totalQuantitySold: totalQty,
      totalRevenue: totalQty * (menu?.price ?? 0),
    };
  });
}

export async function getStockAlerts(branchId: string) {
  const items = await prisma.inventoryItem.findMany({
    where: { branchId },
    select: { id: true, itemName: true, quantityInStock: true, reorderThreshold: true },
  });

  return items
    .filter((item) => Number(item.quantityInStock) < Number(item.reorderThreshold))
    .map((item) => ({
      id: item.id,
      itemName: item.itemName,
      quantityInStock: Number(item.quantityInStock),
      reorderThreshold: Number(item.reorderThreshold),
    }));
}

export async function getFinancialSummary(branchId: string, startDateStr: string, endDateStr: string) {
  const startDate = new Date(startDateStr + "T00:00:00.000Z");
  const endDate = new Date(endDateStr + "T23:59:59.999Z");

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    throw new AppError(400, "Invalid date format. Use YYYY-MM-DD");
  }

  const agg = await prisma.order.aggregate({
    where: {
      branchId,
      status: "PAID",
      createdAt: { gte: startDate, lte: endDate },
    },
    _sum: { totalAmount: true },
    _count: true,
  });

  const totalRevenue = Number(agg._sum.totalAmount ?? 0);
  const totalOrders = agg._count;

  const dailyAggs = await prisma.$queryRawUnsafe<{ day: string; revenue: number; orders: bigint }[]>(
    `SELECT DATE("createdAt") as day,
            COALESCE(SUM("totalAmount"), 0) as revenue,
            COUNT(*) as orders
     FROM "Order"
     WHERE "branchId" = $1
       AND "status" = 'PAID'
       AND "createdAt" >= $2
       AND "createdAt" <= $3
     GROUP BY DATE("createdAt")
     ORDER BY day ASC`,
    branchId, startDate, endDate,
  );

  const dailyBreakdown = dailyAggs.map((r) => ({
    date: r.day,
    revenue: Number(r.revenue),
    orders: Number(r.orders),
  }));

  const topItems = await getTopItemsRaw(branchId, startDate, endDate);

  return {
    totalRevenue,
    totalOrders,
    averageOrderValue: totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0,
    dailyBreakdown,
    topItems,
    startDate: startDateStr,
    endDate: endDateStr,
  };
}

async function getTopItemsRaw(branchId: string, startDate: Date, endDate: Date) {
  const grouped = (await prisma.orderItem.groupBy({
    by: ["menuItemId"],
    where: {
      order: {
        branchId,
        status: "PAID",
        createdAt: { gte: startDate, lte: endDate },
      },
    },
    _sum: { quantity: true },
    _count: true,
    orderBy: { _sum: { quantity: "desc" } },
    take: 10,
  })) as unknown as TopItemEntry[];

  if (grouped.length === 0) return [];

  const menuItemIds = grouped.map((g) => g.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds } },
    select: { id: true, name: true, price: true },
  });

  const menuMap = new Map(menuItems.map((m) => [m.id, { name: m.name, price: Number(m.price) }]));

  return grouped.map((g) => {
    const menu = menuMap.get(g.menuItemId);
    const totalQty = g._sum.quantity ?? 0;
    return {
      menuItemId: g.menuItemId,
      menuItemName: menu?.name ?? "Unknown",
      totalQuantitySold: totalQty,
      totalRevenue: totalQty * (menu?.price ?? 0),
    };
  });
}

export async function getBranchesComparison(startDateStr: string, endDateStr: string) {
  const startDate = new Date(startDateStr + "T00:00:00.000Z");
  const endDate = new Date(endDateStr + "T23:59:59.999Z");

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    throw new AppError(400, "Invalid date format. Use YYYY-MM-DD");
  }

  const branches = await prisma.branch.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  const results = await Promise.all(
    branches.map(async (branch) => {
      const agg = await prisma.order.aggregate({
        where: {
          branchId: branch.id,
          status: "PAID",
          createdAt: { gte: startDate, lte: endDate },
        },
        _sum: { totalAmount: true },
        _count: true,
      });

      return {
        branchName: branch.name,
        totalSales: Number(agg._sum.totalAmount ?? 0),
        orderCount: agg._count,
      };
    }),
  );

  return results;
}
