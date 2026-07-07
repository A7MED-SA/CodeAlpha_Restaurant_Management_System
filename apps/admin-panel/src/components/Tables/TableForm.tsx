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
        <label htmlFor="tableNumber" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Table Number
        </label>
        <input
          id="tableNumber"
          type="number"
          {...register("tableNumber", { valueAsNumber: true })}
          className="w-full"
        />
        {errors.tableNumber && (
          <p className="mt-1 text-sm text-red-600">{errors.tableNumber.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="capacity" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Capacity
        </label>
        <input
          id="capacity"
          type="number"
          {...register("capacity", { valueAsNumber: true })}
          className="w-full"
        />
        {errors.capacity && (
          <p className="mt-1 text-sm text-red-600">{errors.capacity.message}</p>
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
          {isLoading ? "Saving..." : initialData ? "Update" : "Add Table"}
        </button>
      </div>
    </form>
  );
}
