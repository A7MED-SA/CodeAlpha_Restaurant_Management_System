# Spec F06: Reservations (Admin Panel)

## 1. Dependencies
- Backend Phase 6 (Reservations) complete
- Backend endpoints: `POST /reservations`, `GET /reservations`, `PUT /reservations/:id/cancel`
- Spec F01 (Auth Shell) complete

## 2. Pages

| Page | Route | Roles |
|------|-------|-------|
| Reservations | `/reservations` | WAITER, BRANCH_MANAGER, SUPER_ADMIN |

## 3. Reservations Page

### Components
```typescript
// pages/Reservations.tsx
```

**Sections:**
- **Reservation Table:** columns: Customer Name, Phone, Table #, Guests, Date/Time, Status, Actions
- **Date Filter:** default shows today's reservations
- **Create Reservation Button:** opens modal

### Create Reservation Modal
```
Fields:
├── Customer Name (text, required)
├── Phone Number (text, regex: Egyptian mobile format)
├── Number of Guests (number, 1-20)
├── Date & Time (datetime picker — disallow past dates on client side)
└── Table (dropdown: available tables only, showing tableNumber + capacity)
```

### Error Handling
- `409` conflict → show inline error: "Table #{n} is already reserved at this time until {endTime}"
- Past date → client-side Zod validation catches first

### Cancel Reservation
- Confirmation modal
- `useMutation` → `PUT /reservations/:id/cancel`

## 4. React Query
```typescript
useQuery(['reservations', branchId, date], () => fetchReservations(branchId, date))
useQuery(['tables', branchId], () => fetchAvailableTables(branchId)) // for dropdown

useMutation(createReservation, {
  onSuccess: () => queryClient.invalidateQueries(['reservations', branchId])
})
useMutation(cancelReservation, {
  onSuccess: () => queryClient.invalidateQueries(['reservations', branchId])
})
```

## 5. Required Tests

| Test | Description |
|------|-------------|
| Reservation table renders with data | Vitest + RTL |
| Create reservation form validates phone format client-side | Vitest + RTL |
| Past date is disabled in picker | Vitest + RTL |
| 409 conflict shows inline error | Vitest + RTL |
| Cancel shows confirmation then succeeds | Vitest + RTL |
