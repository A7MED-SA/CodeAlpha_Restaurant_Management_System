import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { menuItemFormSchema, type MenuItemFormInput } from "shared-types";
import type { InventoryItem } from "../../services/inventoryService";

interface MenuItemFormProps {
  initialData?: {
    name: string;
    description?: string;
    price: number;
    category: string;
    imageUrl?: string;
    ingredients: { inventoryItemId: string; quantityUsed: number }[];
  };
  inventoryItems: InventoryItem[];
  onSubmit: (data: MenuItemFormInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const CATEGORIES = [
  "Appetizer",
  "Main Course",
  "Dessert",
  "Beverage",
  "Sides",
  "Specials",
];

export function MenuItemForm({
  initialData,
  inventoryItems,
  onSubmit,
  onCancel,
  isLoading,
}: MenuItemFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid },
  } = useForm<MenuItemFormInput>({
    resolver: zodResolver(menuItemFormSchema),
    mode: "onChange",
    defaultValues: initialData ?? {
      name: "",
      description: "",
      price: 0,
      category: "",
      imageUrl: "",
      ingredients: [{ inventoryItemId: "", quantityUsed: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "ingredients",
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto">
      <div>
        <label htmlFor="name" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Name
        </label>
        <input
          id="name"
          {...register("name")}
          className="w-full"
        />
        {errors.name && (
          <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="description" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Description
        </label>
        <textarea
          id="description"
          rows={2}
          {...register("description")}
          className="w-full"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="price" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
            Price
          </label>
          <input
            id="price"
            type="number"
            step="0.01"
            {...register("price", { valueAsNumber: true })}
            className="w-full"
          />
          {errors.price && (
            <p className="mt-1 text-sm text-red-600">{errors.price.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="category" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
            Category
          </label>
          <select
            id="category"
            {...register("category")}
            className="w-full"
          >
            <option value="">Select category</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="imageUrl" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Image URL
        </label>
        <input
          id="imageUrl"
          {...register("imageUrl")}
          placeholder="https://..."
          className="w-full"
        />
        {errors.imageUrl && (
          <p className="mt-1 text-sm text-red-600">{errors.imageUrl.message}</p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider">
            Ingredients
          </label>
          <button
            type="button"
            onClick={() => append({ inventoryItemId: "", quantityUsed: 1 })}
            className="text-xs font-semibold text-primary-600 hover:text-primary-800 transition-pharaoh cursor-pointer"
          >
            + Add Ingredient
          </button>
        </div>
        {errors.ingredients && (
          <p className="mb-2 text-sm text-red-600">{errors.ingredients.message}</p>
        )}
        <div className="space-y-2">
          {fields.map((field, index) => (
            <div key={field.id} className="flex gap-2 items-start">
              <select
                {...register(`ingredients.${index}.inventoryItemId`)}
                className="flex-1"
              >
                <option value="">Select inventory item</option>
                {inventoryItems.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.itemName} ({inv.unit})
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Qty"
                {...register(`ingredients.${index}.quantityUsed`, { valueAsNumber: true })}
                className="w-24"
              />
              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="p-2 text-crimson hover:text-red-800 transition-pharaoh cursor-pointer"
                  aria-label="Remove ingredient"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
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
