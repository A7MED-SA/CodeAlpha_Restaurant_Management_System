import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";
import { CreateBranchInput, UpdateBranchInput } from "./schema.zod";

const ACTIVE_ORDER_STATUSES: ("PENDING" | "PREPARING" | "READY" | "SERVED")[] = ["PENDING", "PREPARING", "READY", "SERVED"];

function todayBounds() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export async function createBranch(data: CreateBranchInput) {
  const existing = await prisma.branch.findFirst({
    where: { name: data.name, address: data.address },
  });
  if (existing) {
    throw new AppError(409, "Branch already exists");
  }

  return prisma.branch.create({ data });
}

export async function listBranches() {
  return prisma.branch.findMany();
}

export async function getBranchSummary(id: string, userRole?: string, userBranchId?: string | null) {
  if (userRole === "BRANCH_MANAGER" && userBranchId !== id) {
    throw new AppError(403, "Insufficient permissions");
  }

  const branch = await prisma.branch.findUnique({ where: { id } });
  if (!branch) {
    throw new AppError(404, "Branch not found");
  }

  const { start, end } = todayBounds();

  const [activeOrdersCount, todaySalesAgg, todayOrdersCount] = await Promise.all([
    prisma.order.count({
      where: { branchId: id, status: { in: ACTIVE_ORDER_STATUSES } },
    }),
    prisma.order.aggregate({
      where: { branchId: id, status: "PAID", createdAt: { gte: start, lte: end } },
      _sum: { totalAmount: true },
    }),
    prisma.order.count({
      where: { branchId: id, createdAt: { gte: start, lte: end } },
    }),
  ]);

  return {
    id: branch.id,
    name: branch.name,
    isActive: branch.isActive,
    activeOrdersCount,
    todaySalesTotal: todaySalesAgg._sum.totalAmount
      ? Number(todaySalesAgg._sum.totalAmount)
      : 0,
    todayOrdersCount,
  };
}

export async function updateBranch(id: string, data: UpdateBranchInput) {
  const existing = await prisma.branch.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, "Branch not found");
  }

  return prisma.branch.update({ where: { id }, data });
}

export async function toggleBranchActive(id: string, force = false) {
  const branch = await prisma.branch.findUnique({ where: { id } });
  if (!branch) {
    throw new AppError(404, "Branch not found");
  }

  if (branch.isActive && !force) {
    const activeOrders = await prisma.order.count({
      where: { branchId: id, status: { in: ACTIVE_ORDER_STATUSES } },
    });
    if (activeOrders > 0) {
      return { requiresConfirmation: true, activeOrders };
    }
  }

  const updated = await prisma.branch.update({
    where: { id },
    data: { isActive: !branch.isActive },
  });

  return updated;
}

export async function createUser(
  data: { name: string; email: string; password: string; role: "BRANCH_MANAGER" | "WAITER" | "KITCHEN"; branchId: string },
  requesterRole: string,
) {
  if (requesterRole === "BRANCH_MANAGER" && data.role !== "WAITER" && data.role !== "KITCHEN") {
    throw new AppError(403, "Cannot assign a role higher than your own");
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError(409, "Email already registered");
  }

  const { default: bcrypt } = await import("bcryptjs");
  const passwordHash = await bcrypt.hash(data.password, 12);

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      branchId: data.branchId,
    },
    select: { id: true, name: true, email: true, role: true, branchId: true, createdAt: true },
  });
}

export async function listUsers(branchId: string) {
  return prisma.user.findMany({
    where: { branchId },
    select: { id: true, name: true, email: true, role: true, branchId: true, createdAt: true },
  });
}

export async function getUser(id: string, scopedBranchId: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, branchId: true, createdAt: true },
  });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  if (user.branchId !== scopedBranchId) {
    throw new AppError(404, "User not found");
  }
  return user;
}

interface UpdateUserData {
  name?: string;
  email?: string;
  password?: string;
  role?: "BRANCH_MANAGER" | "WAITER" | "KITCHEN";
}

export async function updateUser(
  id: string,
  data: UpdateUserData,
  scopedBranchId: string,
  requesterRole: string,
) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  if (user.branchId !== scopedBranchId) {
    throw new AppError(404, "User not found");
  }

  if (data.role && requesterRole === "BRANCH_MANAGER" && data.role !== "WAITER" && data.role !== "KITCHEN") {
    throw new AppError(403, "Cannot assign a role higher than your own");
  }

  let passwordHash: string | undefined;
  if (data.password) {
    const bcrypt = await import("bcryptjs");
    passwordHash = await bcrypt.hash(data.password, 12);
  }

  return prisma.user.update({
    where: { id },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.email && { email: data.email }),
      ...(passwordHash && { passwordHash }),
      ...(data.role && { role: data.role }),
    },
    select: { id: true, name: true, email: true, role: true, branchId: true, createdAt: true },
  });
}

export async function deactivateUser(id: string, requesterId: string, scopedBranchId: string) {
  if (id === requesterId) {
    throw new AppError(400, "Cannot deactivate yourself");
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  if (user.branchId !== scopedBranchId) {
    throw new AppError(404, "User not found");
  }

  await prisma.user.delete({ where: { id } });
}
