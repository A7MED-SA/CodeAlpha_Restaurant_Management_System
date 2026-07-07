import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "../components/ui/Modal";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";
import { UserForm } from "../components/Users/UserForm";
import { fetchUsers, createUser, updateUser, deactivateUser, type User } from "../services/userService";
import { useAuth } from "../hooks/useAuth";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";
import type { CreateUserFormInput } from "shared-types";

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  BRANCH_MANAGER: "Branch Manager",
  WAITER: "Waiter",
  KITCHEN: "Kitchen",
};

export function Users() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deactivatingUser, setDeactivatingUser] = useState<User | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setIsCreateOpen(false);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateUserFormInput }) => updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setEditingUser(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: deactivateUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setDeactivatingUser(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const columns: Column<User>[] = [
    { key: "name", header: "Name" },
    { key: "email", header: "Email" },
    {
      key: "role",
      header: "Role",
      render: (user) => (
        <Badge variant={user.role === "SUPER_ADMIN" ? "danger" : user.role === "BRANCH_MANAGER" ? "warning" : "neutral"}>
          {ROLE_LABELS[user.role] ?? user.role}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (user) => (
        <div className="flex gap-2">
          {currentUser?.role === "SUPER_ADMIN" && (
            <>
              <button
                onClick={() => setEditingUser(user)}
                className="text-xs font-semibold text-primary-600 hover:text-primary-800 transition-pharaoh cursor-pointer"
              >
                Edit
              </button>
              {user.id !== currentUser?.id && (
                <button
                  onClick={() => setDeactivatingUser(user)}
                  className="text-xs font-semibold text-crimson hover:text-red-800 transition-pharaoh cursor-pointer"
                >
                  Deactivate
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8 animate-reveal-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-secondary-900">Users</h1>
          <p className="text-sm text-secondary-500 mt-1">Manage system users.</p>
          <div className="h-0.5 w-10 bg-primary-500 mt-3" />
        </div>
        {currentUser?.role === "SUPER_ADMIN" ? (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="btn-royal cursor-pointer"
          >
            Add User
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-secondary-500 font-medium animate-pulse">Loading users...</div>
      ) : (
        <div className="stela-card overflow-hidden">
          <DataTable
            columns={columns}
            data={users}
            keyExtractor={(u) => u.id}
            emptyMessage="No users found"
          />
        </div>
      )}

      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Add User">
        <UserForm
          onSubmit={(data) => createMutation.mutateAsync(data)}
          onCancel={() => setIsCreateOpen(false)}
        />
      </Modal>

      <Modal isOpen={!!editingUser} onClose={() => setEditingUser(null)} title="Edit User">
        {editingUser && (
          <UserForm
            user={editingUser}
            onSubmit={(data) => updateMutation.mutateAsync({ id: editingUser.id, data })}
            onCancel={() => setEditingUser(null)}
          />
        )}
      </Modal>

      <Modal isOpen={!!deactivatingUser} onClose={() => setDeactivatingUser(null)} title="Deactivate User">
        <div className="space-y-4">
          <p className="text-sm text-secondary-700 font-medium">
            Are you sure you want to deactivate <strong>{deactivatingUser?.name}</strong>?
            They won&apos;t be able to log in until reactivated.
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeactivatingUser(null)}
              className="btn-ghost cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => deactivatingUser && deactivateMutation.mutate(deactivatingUser.id)}
              disabled={deactivateMutation.isPending}
              className="btn-danger cursor-pointer disabled:opacity-50"
            >
              {deactivateMutation.isPending ? "Deactivating..." : "Deactivate"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
