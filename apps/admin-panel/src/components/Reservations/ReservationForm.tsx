import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createReservationSchema, type CreateReservationInput } from "shared-types";
import type { Table } from "../../services/tableService";

interface ReservationFormProps {
  tables: Table[];
  onSubmit: (data: CreateReservationInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ReservationForm({
  tables,
  onSubmit,
  onCancel,
  isLoading,
}: ReservationFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<CreateReservationInput>({
    resolver: zodResolver(createReservationSchema),
    mode: "onChange",
    defaultValues: {
      tableId: "",
      customerName: "",
      phoneNumber: "",
      numberOfGuests: 1,
      reservationDate: undefined,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor="customerName" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Customer Name
        </label>
        <input
          id="customerName"
          {...register("customerName")}
          className="w-full"
        />
        {errors.customerName && (
          <p className="mt-1 text-sm text-red-600">{errors.customerName.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="phoneNumber" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Phone Number
        </label>
        <input
          id="phoneNumber"
          {...register("phoneNumber")}
          placeholder="01xxxxxxxxx"
          className="w-full"
        />
        {errors.phoneNumber && (
          <p className="mt-1 text-sm text-red-600">{errors.phoneNumber.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="numberOfGuests" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
            Number of Guests
          </label>
          <input
            id="numberOfGuests"
            type="number"
            min={1}
            max={20}
            {...register("numberOfGuests")}
            className="w-full"
          />
          {errors.numberOfGuests && (
            <p className="mt-1 text-sm text-red-600">{errors.numberOfGuests.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="tableId" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
            Table
          </label>
          <select
            id="tableId"
            {...register("tableId")}
            className="w-full"
          >
            <option value="">Select a table</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                Table {t.tableNumber} (Capacity: {t.capacity})
              </option>
            ))}
          </select>
          {errors.tableId && (
            <p className="mt-1 text-sm text-red-600">{errors.tableId.message}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="reservationDate" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Date & Time
        </label>
        <input
          id="reservationDate"
          type="datetime-local"
          min={new Date().toISOString().slice(0, 16)}
          {...register("reservationDate")}
          className="w-full"
        />
        {errors.reservationDate && (
          <p className="mt-1 text-sm text-red-600">{errors.reservationDate.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-secondary-100">
        <button
          type="button"
          onClick={onCancel}
          className="btn-ghost cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!isValid || isLoading}
          className="btn-royal cursor-pointer"
        >
          {isLoading ? "Creating..." : "Create Reservation"}
        </button>
      </div>
    </form>
  );
}
