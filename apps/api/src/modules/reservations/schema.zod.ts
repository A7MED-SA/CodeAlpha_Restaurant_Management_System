import { z } from "zod";

export const createReservationSchema = z.object({
  body: z.object({
    tableId: z.string().uuid(),
    customerName: z.string().min(2),
    phoneNumber: z.string().regex(/^01[0-2,5]{1}[0-9]{8}$/),
    numberOfGuests: z.number().int().min(1).max(20),
    reservationDate: z.coerce.date().refine((d) => d > new Date(), "Reservation date must be in the future"),
  }),
});

export const reservationParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const listReservationsQuerySchema = z.object({
  query: z.object({
    date: z.string().optional(),
  }),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>["body"];
