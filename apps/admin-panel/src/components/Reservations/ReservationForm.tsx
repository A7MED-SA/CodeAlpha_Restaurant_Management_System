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
        <label htmlFor="customerName" className="block text-sm font-medium text-secondary-700">
          Customer Name
        </label>
        <input
          id="customerName"
          {...register("customerName")}
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {errors.customerName && (
          <p className="mt-1 text-sm text-red-600">{errors.customerName.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="phoneNumber" className="block text-sm font-medium text-secondary-700">
          Phone Number
        </label>
        <input
          id="phoneNumber"
          {...register("phoneNumber")}
          placeholder="01xxxxxxxxx"
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {errors.phoneNumber && (
          <p className="mt-1 text-sm text-red-600">{errors.phoneNumber.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="numberOfGuests" className="block text-sm font-medium text-secondary-700">
            Number of Guests
          </label>
          <input
            id="numberOfGuests"
            type="number"
            min={1}
            max={20}
            {...register("numberOfGuests")}
            className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
          {errors.numberOfGuests && (
            <p className="mt-1 text-sm text-red-600">{errors.numberOfGuests.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="tableId" className="block text-sm font-medium text-secondary-700">
            Table
          </label>
          <select
            id="tableId"
            {...register("tableId")}
            className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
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
        <label htmlFor="reservationDate" className="block text-sm font-medium text-secondary-700">
          Date & Time
        </label>
        <input
          id="reservationDate"
          type="datetime-local"
          min={new Date().toISOString().slice(0, 16)}
          {...register("reservationDate")}
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {errors.reservationDate && (
          <p className="mt-1 text-sm text-red-600">{errors.reservationDate.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-md hover:bg-secondary-200 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!isValid || isLoading}
          className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {isLoading ? "Creating..." : "Create Reservation"}
        </button>
      </div>
    </form>
  );
}
