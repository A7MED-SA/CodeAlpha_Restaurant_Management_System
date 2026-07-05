# Spec 06: Reservations Module

## 1. Dependencies
- Phase 4 (Tables & QR) complete
- `branchScope` middleware

## 2. Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| POST | `/api/v1/reservations` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN | Create reservation (checks time conflict) |
| GET | `/api/v1/reservations` | JWT | WAITER, BRANCH_MANAGER, SUPER_ADMIN | List reservations for branch |
| PUT | `/api/v1/reservations/:id/cancel` | JWT | BRANCH_MANAGER, SUPER_ADMIN, WAITER | Cancel reservation |

## 3. Zod Schemas

```typescript
// createReservationSchema
body: {
  tableId: string().uuid(),
  customerName: string().min(2),
  phoneNumber: string().regex(/^01[0-2,5]{1}[0-9]{8}$/),
  numberOfGuests: number().int().min(1).max(20),
  reservationDate: z.coerce.date().refine(d => d > new Date(), "Must be in the future")
}

// cancelReservationSchema
params: { id: string().uuid() }
```

## 4. Service Methods

### 4.1 `createReservation(data, branchId)` — **Inside `$transaction`**

```
BEGIN TRANSACTION
  ├── Validate table exists + belongs to branchId
  ├── Check table capacity >= numberOfGuests
  ├── checkReservationConflict(tableId, reservationDate)
  │     └── Find CONFIRMED reservation on same table
  │         WHERE reservationDate overlaps within ±120 min window
  ├── If conflict → throw AppError(409)
  ├── Create reservation with CONFIRMED status
  └── COMMIT
```

### 4.2 `checkReservationConflict(tableId, reservationDate, durationMinutes = 120)`

```typescript
async function checkReservationConflict(
  tableId: string,
  reservationDate: Date,
  durationMinutes = 120
): Promise<boolean> {
  const start = new Date(reservationDate);
  const end = new Date(start.getTime() + durationMinutes * 60_000);

  const conflict = await prisma.reservation.findFirst({
    where: {
      tableId,
      status: 'CONFIRMED',
      reservationDate: {
        gte: new Date(start.getTime() - durationMinutes * 60_000),
        lt: end
      }
    }
  });
  return conflict !== null;
}
```

### 4.3 `listReservations(branchId, dateFilter?)`
- List reservations for branch, ordered by reservationDate
- Optional date filter

### 4.4 `cancelReservation(id, branchId)`
- Set status to CANCELLED
- Only CONFIRMED reservations can be cancelled

## 5. Business Rules

| Rule | Implementation |
|------|----------------|
| Time overlap window: ±120 min from requested start | `checkReservationConflict` |
| Only CONFIRMED can be cancelled | Check status before update |
| Table capacity must accommodate guests | Compare `numberOfGuests ≤ table.capacity` |
| Reservation date must be in the future | Zod `refine` |

## 6. Error Scenarios

| Scenario | Code | Message |
|----------|------|---------|
| Time conflict with existing reservation | 409 | "Table is already reserved during this time" |
| Table not found | 404 | "Table not found" |
| Guests exceed capacity | 400 | "Table capacity is {cap}, but {guests} guests provided" |
| Cancel already CANCELLED reservation | 400 | "Reservation is already cancelled" |
| Past reservation date | 400 | "Reservation date must be in the future" |

## 7. Required Tests

| Test | Type |
|------|------|
| Create reservation → 201 | Integration |
| Two reservations on same table, 30 min apart → second fails 409 | Integration |
| Two reservations on same table, 3 hours apart → both succeed | Integration |
| Cancel reservation → status = CANCELLED | Integration |
| Create reservation with past date → 400 | Integration |
| Create reservation exceeding capacity → 400 | Integration |
