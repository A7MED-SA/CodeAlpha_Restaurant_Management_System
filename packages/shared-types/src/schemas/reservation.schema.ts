import { z } from "zod";

export const createReservationSchema = z.object({
  tableId: z.string().uuid(),
  customerName: z.string().min(2, "Name must be at least 2 characters"),
  phoneNumber: z
    .string()
    .regex(/^01[0-2,5]{1}[0-9]{8}$/, "Invalid Egyptian mobile number"),
  numberOfGuests: z.coerce.number().int().min(1, "At least 1 guest").max(20, "Max 20 guests"),
  reservationDate: z.coerce.date().refine((d) => d > new Date(), "Date must be in the future"),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;

export type ReservationStatus = "CONFIRMED" | "CANCELLED" | "COMPLETED";

export interface Reservation {
  id: string;
  branchId: string;
  tableId: string;
  customerName: string;
  phoneNumber: string;
  numberOfGuests: number;
  reservationDate: string;
  status: ReservationStatus;
  createdAt: string;
  table: {
    tableNumber: number;
    capacity: number;
  };
}
