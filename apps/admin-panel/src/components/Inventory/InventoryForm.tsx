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
        <label htmlFor="itemName" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Item Name
        </label>
        <input
          id="itemName"
          {...register("itemName")}
          className="w-full"
        />
        {errors.itemName && (
          <p className="mt-1 text-sm text-red-600">{errors.itemName.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="unit" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Unit
        </label>
        <input
          id="unit"
          {...register("unit")}
          placeholder="e.g. kg, liters, pcs"
          className="w-full"
        />
        {errors.unit && (
          <p className="mt-1 text-sm text-red-600">{errors.unit.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="quantityInStock" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
            Quantity in Stock
          </label>
          <input
            id="quantityInStock"
            type="number"
            step="0.01"
            {...register("quantityInStock", { valueAsNumber: true })}
            className="w-full"
          />
          {errors.quantityInStock && (
            <p className="mt-1 text-sm text-red-600">{errors.quantityInStock.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="reorderThreshold" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
            Reorder Threshold
          </label>
          <input
            id="reorderThreshold"
            type="number"
            step="0.01"
            {...register("reorderThreshold", { valueAsNumber: true })}
            className="w-full"
          />
          {errors.reorderThreshold && (
            <p className="mt-1 text-sm text-red-600">{errors.reorderThreshold.message}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="supplier" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Supplier
        </label>
        <input
          id="supplier"
          {...register("supplier")}
          className="w-full"
        />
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
          {isLoading ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}
