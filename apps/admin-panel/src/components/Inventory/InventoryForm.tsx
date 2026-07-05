import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { inventoryFormSchema, type InventoryFormInput } from "shared-types";

interface InventoryFormProps {
  initialData?: {
    itemName: string;
    unit: string;
    quantityInStock: number;
    reorderThreshold: number;
    supplier?: string;
  };
  onSubmit: (data: InventoryFormInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function InventoryForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
}: InventoryFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<InventoryFormInput>({
    resolver: zodResolver(inventoryFormSchema),
    mode: "onChange",
    defaultValues: initialData ?? {
      itemName: "",
      unit: "",
      quantityInStock: 0,
      reorderThreshold: 0,
      supplier: "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor="itemName" className="block text-sm font-medium text-secondary-700">
          Item Name
        </label>
        <input
          id="itemName"
          {...register("itemName")}
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {errors.itemName && (
          <p className="mt-1 text-sm text-red-600">{errors.itemName.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="unit" className="block text-sm font-medium text-secondary-700">
          Unit
        </label>
        <input
          id="unit"
          {...register("unit")}
          placeholder="e.g. kg, liters, pcs"
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        {errors.unit && (
          <p className="mt-1 text-sm text-red-600">{errors.unit.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="quantityInStock" className="block text-sm font-medium text-secondary-700">
            Quantity in Stock
          </label>
          <input
            id="quantityInStock"
            type="number"
            step="0.01"
            {...register("quantityInStock", { valueAsNumber: true })}
            className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
          {errors.quantityInStock && (
            <p className="mt-1 text-sm text-red-600">{errors.quantityInStock.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="reorderThreshold" className="block text-sm font-medium text-secondary-700">
            Reorder Threshold
          </label>
          <input
            id="reorderThreshold"
            type="number"
            step="0.01"
            {...register("reorderThreshold", { valueAsNumber: true })}
            className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
          {errors.reorderThreshold && (
            <p className="mt-1 text-sm text-red-600">{errors.reorderThreshold.message}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="supplier" className="block text-sm font-medium text-secondary-700">
          Supplier
        </label>
        <input
          id="supplier"
          {...register("supplier")}
          className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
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
          {isLoading ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}
