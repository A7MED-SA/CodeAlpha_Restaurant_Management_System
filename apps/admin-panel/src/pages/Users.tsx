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
                className="text-primary-600 hover:text-primary-800 text-sm font-medium"
              >
                Edit
              </button>
              {user.id !== currentUser?.id && (
                <button
                  onClick={() => setDeactivatingUser(user)}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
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
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Users</h1>
          <p className="mt-1 text-sm text-secondary-600">Manage system users.</p>
        </div>
        {currentUser?.role === "SUPER_ADMIN" ? (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
          >
            Add User
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-secondary-500">Loading users...</div>
      ) : (
        <div className="bg-white rounded-lg border border-secondary-200">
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
          <p className="text-sm text-secondary-600">
            Are you sure you want to deactivate <strong>{deactivatingUser?.name}</strong>?
            They won&apos;t be able to log in until reactivated.
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeactivatingUser(null)}
              className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-lg hover:bg-secondary-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => deactivatingUser && deactivateMutation.mutate(deactivatingUser.id)}
              disabled={deactivateMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {deactivateMutation.isPending ? "Deactivating..." : "Deactivate"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
