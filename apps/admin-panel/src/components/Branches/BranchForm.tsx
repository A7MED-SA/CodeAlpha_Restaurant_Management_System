import { useState } from "react";
import { createBranchSchema, type CreateBranchInput } from "shared-types";
import type { Branch } from "../../services/branchService";

interface BranchFormProps {
  branch?: Branch;
  onSubmit: (data: CreateBranchInput) => Promise<unknown>;
  onCancel: () => void;
}

export function BranchForm({ branch, onSubmit, onCancel }: BranchFormProps) {
  const [formData, setFormData] = useState<CreateBranchInput>({
    name: branch?.name ?? "",
    address: branch?.address ?? "",
    phone: branch?.phone ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const result = createBranchSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const path = issue.path[0];
        if (typeof path === "string") {
          fieldErrors[path] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(result.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setServerError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="border border-red-200 bg-red-50 p-3 text-xs text-red-700" role="alert">
          {serverError}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Branch Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          className="w-full"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
        />
        {errors.name && (
          <p id="name-error" className="mt-1 text-xs text-red-600">{errors.name}</p>
        )}
      </div>

      <div>
        <label htmlFor="address" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Address
        </label>
        <input
          id="address"
          name="address"
          type="text"
          value={formData.address}
          onChange={handleChange}
          className="w-full"
          aria-invalid={!!errors.address}
          aria-describedby={errors.address ? "address-error" : undefined}
        />
        {errors.address && (
          <p id="address-error" className="mt-1 text-xs text-red-600">{errors.address}</p>
        )}
      </div>

      <div>
        <label htmlFor="phone" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
          Phone
        </label>
        <input
          id="phone"
          name="phone"
          type="text"
          value={formData.phone}
          onChange={handleChange}
          className="w-full"
          aria-invalid={!!errors.phone}
          aria-describedby={errors.phone ? "phone-error" : undefined}
        />
        {errors.phone && (
          <p id="phone-error" className="mt-1 text-xs text-red-600">{errors.phone}</p>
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
          disabled={isSubmitting}
          className="btn-royal cursor-pointer"
        >
          {isSubmitting ? "Saving..." : branch ? "Update Branch" : "Create Branch"}
        </button>
      </div>
    </form>
  );
}
