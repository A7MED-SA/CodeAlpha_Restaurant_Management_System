import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";
import { CreateReservationInput } from "./schema.zod";

const DURATION_MINUTES = 120;

async function checkReservationConflict(tableId: string, reservationDate: Date): Promise<boolean> {
  const start = new Date(reservationDate);
  const end = new Date(start.getTime() + DURATION_MINUTES * 60_000);

  const conflict = await prisma.reservation.findFirst({
    where: {
      tableId,
      status: "CONFIRMED",
      reservationDate: {
        gte: new Date(start.getTime() - DURATION_MINUTES * 60_000),
        lt: end,
      },
    },
  });

  return conflict !== null;
}

export async function createReservation(data: CreateReservationInput, branchId: string) {
  return prisma.$transaction(async (tx) => {
    const table = await tx.table.findUnique({ where: { id: data.tableId } });
    if (!table || table.branchId !== branchId) {
      throw new AppError(404, "Table not found");
    }

    if (table.capacity < data.numberOfGuests) {
      throw new AppError(400, `Table capacity is ${table.capacity}, but ${data.numberOfGuests} guests provided`);
    }

    const hasConflict = await checkReservationConflict(data.tableId, data.reservationDate);
    if (hasConflict) {
      throw new AppError(409, "Table is already reserved during this time");
    }

    return tx.reservation.create({
      data: {
        branchId,
        tableId: data.tableId,
        customerName: data.customerName,
        phoneNumber: data.phoneNumber,
        numberOfGuests: data.numberOfGuests,
        reservationDate: data.reservationDate,
      },
    });
  });
}

export async function listReservations(branchId: string, dateFilter?: string) {
  const where: Record<string, unknown> = { branchId };

  if (dateFilter) {
    const date = new Date(dateFilter);
    const nextDay = new Date(date.getTime() + 24 * 60 * 60 * 1000);
    where.reservationDate = { gte: date, lt: nextDay };
  }

  return prisma.reservation.findMany({
    where,
    orderBy: { reservationDate: "asc" },
    include: { table: { select: { tableNumber: true, capacity: true } } },
  });
}

export async function cancelReservation(id: string, branchId: string) {
  const reservation = await prisma.reservation.findUnique({ where: { id } });
  if (!reservation || reservation.branchId !== branchId) {
    throw new AppError(404, "Reservation not found");
  }

  if (reservation.status !== "CONFIRMED") {
    throw new AppError(400, "Reservation is already cancelled");
  }

  return prisma.reservation.update({
    where: { id },
    data: { status: "CANCELLED" },
  });
}
