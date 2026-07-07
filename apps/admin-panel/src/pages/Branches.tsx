import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "../components/ui/Modal";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";
import { BranchForm } from "../components/Branches/BranchForm";
import { DeactivateModal } from "../components/Branches/DeactivateModal";
import {
  fetchBranches,
  createBranch,
  updateBranch,
  toggleBranchActive,
  type Branch,
} from "../services/branchService";
import type { CreateBranchInput } from "shared-types";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";
import { useAuth } from "../hooks/useAuth";

export function Branches() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [deactivatingBranch, setDeactivatingBranch] = useState<Branch | null>(null);
  const [pendingDeactivation, setPendingDeactivation] = useState<{ id: string; activeOrders: number } | null>(null);

  const { data: branches = [], isLoading } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

  const createMutation = useMutation({
    mutationFn: createBranch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      setIsCreateOpen(false);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateBranchInput }) => updateBranch(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      setEditingBranch(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, force }: { id: string; force?: boolean }) => toggleBranchActive(id, force),
    onSuccess: (result, variables) => {
      if ("requiresConfirmation" in result) {
        setPendingDeactivation({ id: variables.id, activeOrders: result.activeOrders });
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      setDeactivatingBranch(null);
      setPendingDeactivation(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const handleToggle = (branch: Branch) => {
    setDeactivatingBranch(branch);
    toggleMutation.mutate({ id: branch.id, force: false });
  };

  const handleConfirmDeactivate = () => {
    if (!pendingDeactivation) return;
    toggleMutation.mutate({ id: pendingDeactivation.id, force: true });
  };

  const columns: Column<Branch>[] = [
    { key: "name", header: "Name" },
    { key: "address", header: "Address" },
    { key: "phone", header: "Phone" },
    {
      key: "isActive",
      header: "Status",
      render: (branch) => (
        <Badge variant={branch.isActive ? "success" : "danger"}>
          {branch.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (branch) =>
        user?.role === "SUPER_ADMIN" ? (
          <div className="flex gap-3">
            <button
              onClick={() => setEditingBranch(branch)}
              className="text-xs font-semibold text-primary-600 hover:text-primary-800 transition-pharaoh cursor-pointer"
            >
              Edit
            </button>
            <button
              onClick={() => handleToggle(branch)}
              className={`text-xs font-semibold transition-pharaoh cursor-pointer ${
                branch.isActive
                  ? "text-crimson hover:text-red-800"
                  : "text-green-600 hover:text-green-800"
              }`}
            >
              {branch.isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-8 animate-reveal-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-secondary-900">Branches</h1>
          <p className="text-sm text-secondary-500 mt-1">Manage restaurant branches.</p>
          <div className="h-0.5 w-10 bg-primary-500 mt-3" />
        </div>
        {user?.role === "SUPER_ADMIN" ? (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="btn-royal cursor-pointer"
          >
            Add Branch
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-secondary-500 font-medium animate-pulse">Loading branches...</div>
      ) : (
        <div className="stela-card overflow-hidden">
          <DataTable
            columns={columns}
            data={branches}
            keyExtractor={(b) => b.id}
            emptyMessage="No branches found"
          />
        </div>
      )}

      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create Branch">
        <BranchForm
          onSubmit={(data) => createMutation.mutateAsync(data)}
          onCancel={() => setIsCreateOpen(false)}
        />
      </Modal>

      <Modal isOpen={!!editingBranch} onClose={() => setEditingBranch(null)} title="Edit Branch">
        {editingBranch && (
          <BranchForm
            branch={editingBranch}
            onSubmit={(data) => updateMutation.mutateAsync({ id: editingBranch.id, data })}
            onCancel={() => setEditingBranch(null)}
          />
        )}
      </Modal>

      <DeactivateModal
        isOpen={!!deactivatingBranch && !pendingDeactivation}
        onClose={() => {
          setDeactivatingBranch(null);
          setPendingDeactivation(null);
        }}
        onConfirm={handleConfirmDeactivate}
        branchName={deactivatingBranch?.name ?? ""}
        activeOrders={pendingDeactivation?.activeOrders}
        isSubmitting={toggleMutation.isPending}
      />

      {pendingDeactivation && (
        <DeactivateModal
          isOpen={true}
          onClose={() => {
            setDeactivatingBranch(null);
            setPendingDeactivation(null);
          }}
          onConfirm={handleConfirmDeactivate}
          branchName={deactivatingBranch?.name ?? ""}
          activeOrders={pendingDeactivation.activeOrders}
          isSubmitting={toggleMutation.isPending}
        />
      )}
    </div>
  );
}
