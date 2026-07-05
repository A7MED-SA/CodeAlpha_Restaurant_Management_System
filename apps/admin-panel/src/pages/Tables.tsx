import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchTables,
  createTable,
  updateTable,
  updateTableStatus,
  fetchQRCodeBlob,
  type Table,
} from "../services/tableService";
import { TableMap } from "../components/Tables/TableMap";
import { TableForm } from "../components/Tables/TableForm";
import { OrderForm } from "../components/Orders/OrderForm";
import { Modal } from "../components/ui/Modal";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";
import { useAuth } from "../hooks/useAuth";

export function Tables() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [orderTable, setOrderTable] = useState<Table | null>(null);

  const { data: tables = [], isLoading } = useQuery({
    queryKey: ["tables"],
    queryFn: fetchTables,
    refetchInterval: 10000,
  });

  const createMutation = useMutation({
    mutationFn: createTable,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      setIsCreateOpen(false);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { tableNumber?: number; capacity?: number } }) =>
      updateTable(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      setEditingTable(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Table["status"] }) =>
      updateTableStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      setStatusError(null);
    },
    onError: (error: Error) => {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatusError(msg ?? "Failed to update status. There may be active orders for this table.");
    },
  });

  async function handlePrintQR(table: Table) {
    try {
      const blob = await fetchQRCodeBlob(table.id);
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(`<!DOCTYPE html><html><head><title>QR Code - Table ${table.tableNumber}</title></head><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh"><img src="${dataUrl}" onload="window.print()" /></body></html>`);
          printWindow.document.close();
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      showToast("Failed to load QR code", "error");
    }
  }

  function getAvailableTransitions(currentStatus: Table["status"]): Table["status"][] {
    switch (currentStatus) {
      case "AVAILABLE":
        return ["OCCUPIED", "RESERVED"];
      case "OCCUPIED":
        return ["AVAILABLE", "RESERVED"];
      case "RESERVED":
        return ["AVAILABLE", "OCCUPIED"];
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Tables</h1>
          <p className="mt-1 text-sm text-secondary-600">Manage restaurant tables and floor layout.</p>
        </div>
        {user?.role === "SUPER_ADMIN" || user?.role === "BRANCH_MANAGER" ? (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
          >
            Add Table
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-secondary-500">Loading tables...</div>
      ) : (
        <div className="bg-white rounded-lg border border-secondary-200 p-6">
          <TableMap
            tables={tables}
            onSelect={setSelectedTable}
            selectedId={selectedTable?.id}
          />
        </div>
      )}

      {/* Selected Table Action Panel */}
      {selectedTable && (
        <div className="mt-6 bg-white rounded-lg border border-secondary-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900">
              Table {selectedTable.tableNumber} — Actions
            </h2>
            <button
              onClick={() => setSelectedTable(null)}
              className="text-secondary-400 hover:text-secondary-600 transition-colors"
              aria-label="Close panel"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4 text-sm">
            <div>
              <span className="text-secondary-500">Status</span>
              <p className="font-medium text-secondary-900">{selectedTable.status}</p>
            </div>
            <div>
              <span className="text-secondary-500">Capacity</span>
              <p className="font-medium text-secondary-900">{selectedTable.capacity} seats</p>
            </div>
            <div>
              <span className="text-secondary-500">Table #</span>
              <p className="font-medium text-secondary-900">{selectedTable.tableNumber}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {user?.role === "SUPER_ADMIN" || user?.role === "BRANCH_MANAGER" ? (
              <button
                onClick={() => setEditingTable(selectedTable)}
                className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-md hover:bg-secondary-200 transition-colors"
              >
                Edit
              </button>
            ) : null}
            {selectedTable.status === "AVAILABLE" && (
              <button
                onClick={() => setOrderTable(selectedTable)}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 transition-colors"
              >
                Create Order
              </button>
            )}
            <button
              onClick={() => handlePrintQR(selectedTable)}
              className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-md hover:bg-secondary-200 transition-colors"
            >
              Print QR
            </button>
            {getAvailableTransitions(selectedTable.status).map((newStatus) => (
              <button
                key={newStatus}
                onClick={() =>
                  statusMutation.mutate({ id: selectedTable.id, status: newStatus })
                }
                disabled={statusMutation.isPending}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors disabled:opacity-50 ${
                  newStatus === "AVAILABLE"
                    ? "text-green-700 bg-green-50 hover:bg-green-100"
                    : newStatus === "OCCUPIED"
                    ? "text-red-700 bg-red-50 hover:bg-red-100"
                    : "text-yellow-700 bg-yellow-50 hover:bg-yellow-100"
                }`}
              >
                {statusMutation.isPending ? "Changing..." : `Set ${newStatus.charAt(0) + newStatus.slice(1).toLowerCase()}`}
              </button>
            ))}
          </div>

          {statusError && (
            <p className="mt-3 text-sm text-red-600">{statusError}</p>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 flex items-center gap-4 text-sm text-secondary-600">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded bg-green-300"></span> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded bg-red-300"></span> Occupied
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded bg-yellow-300"></span> Reserved
        </span>
      </div>

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Add Table">
        <TableForm
          onSubmit={(data) => createMutation.mutate(data)}
          onCancel={() => setIsCreateOpen(false)}
          isLoading={createMutation.isPending}
        />
      </Modal>

      {/* Order Form Modal */}
      {orderTable && (
        <OrderForm
          tableId={orderTable.id}
          tableNumber={orderTable.tableNumber}
          onSuccess={() => {
            setOrderTable(null);
            setSelectedTable(null);
          }}
          onCancel={() => setOrderTable(null)}
        />
      )}

      {/* Edit Modal */}
      <Modal isOpen={!!editingTable} onClose={() => setEditingTable(null)} title="Edit Table">
        {editingTable && (
          <TableForm
            initialData={{ tableNumber: editingTable.tableNumber, capacity: editingTable.capacity }}
            onSubmit={(data) =>
              updateMutation.mutate({ id: editingTable.id, data })
            }
            onCancel={() => setEditingTable(null)}
            isLoading={updateMutation.isPending}
          />
        )}
      </Modal>
    </div>
  );
}
