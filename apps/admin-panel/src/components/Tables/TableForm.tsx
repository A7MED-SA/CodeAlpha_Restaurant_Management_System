import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createTableSchema, type CreateTableInput } from "shared-types";

interface TableFormProps {
  initialData?: { tableNumber: number; capacity: number };
  onSubmit: (data: CreateTableInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function TableForm({ initialData, onSubmit, onCancel, isLoading }: TableFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<CreateTableInput>({
    resolver: zodResolver(createTableSchema),
    mode: "onChange",
    defaultValues: initialData ?? { tableNumber: 1, capacity: 4 },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor="tableNumber" className="block text-sm font-medium text-secondary-700">
          Table Number
        </label>
        <input
          id="tableNumber"
          type="number"
          {...register("tableNumber", { valueAsNumber: true })}
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {errors.tableNumber && (
          <p className="mt-1 text-sm text-red-600">{errors.tableNumber.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="capacity" className="block text-sm font-medium text-secondary-700">
          Capacity
        </label>
        <input
          id="capacity"
          type="number"
          {...register("capacity", { valueAsNumber: true })}
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {errors.capacity && (
          <p className="mt-1 text-sm text-red-600">{errors.capacity.message}</p>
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
          {isLoading ? "Saving..." : initialData ? "Update" : "Add Table"}
        </button>
      </div>
    </form>
  );
}
