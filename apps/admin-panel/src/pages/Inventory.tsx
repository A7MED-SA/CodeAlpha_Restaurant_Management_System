import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchInventory,
  createInventoryItem,
  updateInventoryItem,
  type InventoryItem,
} from "../services/inventoryService";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { InventoryForm } from "../components/Inventory/InventoryForm";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";

export function Inventory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [restockingItem, setRestockingItem] = useState<InventoryItem | null>(null);
  const [restockQty, setRestockQty] = useState("");

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: fetchInventory,
  });

  const createMutation = useMutation({
    mutationFn: createInventoryItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setIsCreateOpen(false);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateInventoryItem>[1] }) =>
      updateInventoryItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setEditingItem(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const restockMutation = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      updateInventoryItem(id, {
        quantityInStock:
          Number(items.find((i) => i.id === id)?.quantityInStock ?? 0) + quantity,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setRestockingItem(null);
      setRestockQty("");
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  function getStockStatus(item: InventoryItem): "danger" | "warning" | "normal" {
    const stock = Number(item.quantityInStock);
    const threshold = Number(item.reorderThreshold);
    if (stock < threshold) return "danger";
    if (stock <= threshold * 1.5) return "warning";
    return "normal";
  }

  const columns: Column<InventoryItem>[] = [
    { key: "itemName", header: "Item Name" },
    { key: "unit", header: "Unit" },
    {
      key: "quantityInStock",
      header: "Qty in Stock",
      render: (item) => {
        const status = getStockStatus(item);
        return (
          <span className={status === "danger" ? "font-semibold text-red-700" : status === "warning" ? "font-semibold text-yellow-700" : ""}>
            {Number(item.quantityInStock)}
          </span>
        );
      },
    },
    {
      key: "reorderThreshold",
      header: "Reorder Threshold",
      render: (item) => Number(item.reorderThreshold),
    },
    {
      key: "supplier",
      header: "Supplier",
      render: (item) => item.supplier ?? "—",
    },
    {
      key: "status",
      header: "Status",
      render: (item) => {
        const status = getStockStatus(item);
        if (status === "danger") return <Badge variant="danger">Low Stock</Badge>;
        if (status === "warning") return <Badge variant="warning">Approaching</Badge>;
        return <Badge variant="success">In Stock</Badge>;
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) => (
        <div className="flex gap-2">
          {user?.role === "SUPER_ADMIN" || user?.role === "BRANCH_MANAGER" ? (
            <>
              <button
                onClick={() => setRestockingItem(item)}
                className="text-sm text-green-600 hover:text-green-800 font-medium"
              >
                Restock
              </button>
              <button
                onClick={() => setEditingItem(item)}
                className="text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Edit
              </button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Inventory</h1>
          <p className="mt-1 text-sm text-secondary-600">Manage stock levels and suppliers.</p>
        </div>
        {user?.role === "SUPER_ADMIN" || user?.role === "BRANCH_MANAGER" ? (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 transition-colors"
          >
            Add Item
          </button>
        ) : null}
      </div>

      <div className="bg-white rounded-lg border border-secondary-200 shadow-sm">
        <DataTable
          columns={columns}
          data={items}
          keyExtractor={(item) => item.id}
          emptyMessage="No inventory items yet."
        />
      </div>

      {isLoading && (
        <div className="text-center py-12 text-secondary-500">Loading inventory...</div>
      )}

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Add Inventory Item">
        <InventoryForm
          onSubmit={(data) => createMutation.mutate(data)}
          onCancel={() => setIsCreateOpen(false)}
          isLoading={createMutation.isPending}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editingItem} onClose={() => setEditingItem(null)} title="Edit Inventory Item">
        {editingItem && (
          <InventoryForm
            initialData={{
              itemName: editingItem.itemName,
              unit: editingItem.unit,
              quantityInStock: Number(editingItem.quantityInStock),
              reorderThreshold: Number(editingItem.reorderThreshold),
              supplier: editingItem.supplier ?? "",
            }}
            onSubmit={(data) =>
              updateMutation.mutate({ id: editingItem.id, data })
            }
            onCancel={() => setEditingItem(null)}
            isLoading={updateMutation.isPending}
          />
        )}
      </Modal>

      {/* Restock Modal */}
      <Modal
        isOpen={!!restockingItem}
        onClose={() => {
          setRestockingItem(null);
          setRestockQty("");
        }}
        title={`Restock: ${restockingItem?.itemName ?? ""}`}
      >
        {restockingItem && (
          <div className="space-y-4">
            <p className="text-sm text-secondary-600">
              Current stock: <span className="font-medium">{Number(restockingItem.quantityInStock)}</span> {restockingItem.unit}
            </p>
            <div>
              <label htmlFor="restockQty" className="block text-sm font-medium text-secondary-700">
                Quantity to Add
              </label>
              <input
                id="restockQty"
                type="number"
                step="0.01"
                min="0.01"
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                className="mt-1 block w-full rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setRestockingItem(null);
                  setRestockQty("");
                }}
                className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-md hover:bg-secondary-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const qty = parseFloat(restockQty);
                  if (qty > 0) {
                    restockMutation.mutate({ id: restockingItem.id, quantity: qty });
                  }
                }}
                disabled={!restockQty || parseFloat(restockQty) <= 0 || restockMutation.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {restockMutation.isPending ? "Restocking..." : "Restock"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
