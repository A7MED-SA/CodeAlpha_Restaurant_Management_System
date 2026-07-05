import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { createUserFormSchema, type CreateUserFormInput, type UserRole } from "shared-types";
import { fetchBranches } from "../../services/branchService";
import { useAuth } from "../../hooks/useAuth";
import type { User } from "../../services/userService";

interface UserFormProps {
  user?: User;
  onSubmit: (data: CreateUserFormInput) => Promise<unknown>;
  onCancel: () => void;
}

const ALL_ROLES: { value: UserRole; label: string }[] = [
  { value: "BRANCH_MANAGER", label: "Branch Manager" },
  { value: "WAITER", label: "Waiter" },
  { value: "KITCHEN", label: "Kitchen" },
];

const MANAGER_RESTRICTED_ROLES: { value: UserRole; label: string }[] = [
  { value: "WAITER", label: "Waiter" },
  { value: "KITCHEN", label: "Kitchen" },
];

export function UserForm({ user, onSubmit, onCancel }: UserFormProps) {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

  const schema = user ? createUserFormSchema.partial({ password: true }) : createUserFormSchema;

  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
    setError,
  } = useForm<CreateUserFormInput>({
    resolver: zodResolver(schema as typeof createUserFormSchema),
    mode: "onChange",
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      password: "",
      role: (user?.role as CreateUserFormInput["role"]) ?? "WAITER",
      branchId: user?.branchId ?? currentUser?.branchId ?? "",
    },
  });

  const availableRoles = isSuperAdmin ? ALL_ROLES : MANAGER_RESTRICTED_ROLES;

  const handleFormSubmit = async (data: CreateUserFormInput) => {
    try {
      await onSubmit(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setError("root", { message });
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      {errors.root && (
        <div className="p-3 rounded-md bg-red-50 text-red-700 text-sm" role="alert">
          {errors.root.message}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-secondary-700 mb-1">
          Name
        </label>
        <input
          id="name"
          {...register("name")}
          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
            errors.name ? "border-red-500" : "border-secondary-300"
          }`}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
        />
        {errors.name && (
          <p id="name-error" className="mt-1 text-xs text-red-600">{errors.name.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-secondary-700 mb-1">
          Email
        </label>
        <input
          id="email"
          type="email"
          {...register("email")}
          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
            errors.email ? "border-red-500" : "border-secondary-300"
          }`}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email && (
          <p id="email-error" className="mt-1 text-xs text-red-600">{errors.email.message}</p>
        )}
      </div>

      {!user && (
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-secondary-700 mb-1">
            Password
          </label>
          <input
            id="password"
            type="password"
            {...register("password")}
            className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
              errors.password ? "border-red-500" : "border-secondary-300"
            }`}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          {errors.password && (
            <p id="password-error" className="mt-1 text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>
      )}

      <div>
        <label htmlFor="role" className="block text-sm font-medium text-secondary-700 mb-1">
          Role
        </label>
        <select
          id="role"
          {...register("role")}
          className="w-full px-3 py-2 border border-secondary-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {availableRoles.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {isSuperAdmin && (
        <div>
          <label htmlFor="branchId" className="block text-sm font-medium text-secondary-700 mb-1">
            Branch
          </label>
          <select
            id="branchId"
            {...register("branchId")}
            className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
              errors.branchId ? "border-red-500" : "border-secondary-300"
            }`}
            aria-invalid={!!errors.branchId}
            aria-describedby={errors.branchId ? "branchId-error" : undefined}
          >
            <option value="">Select a branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          {errors.branchId && (
            <p id="branchId-error" className="mt-1 text-xs text-red-600">{errors.branchId.message}</p>
          )}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-lg hover:bg-secondary-200 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!isValid || isSubmitting}
          className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {isSubmitting ? "Saving..." : user ? "Update User" : "Create User"}
        </button>
      </div>
    </form>
  );
}
