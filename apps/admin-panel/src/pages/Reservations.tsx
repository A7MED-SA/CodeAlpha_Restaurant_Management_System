import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { Modal } from "../components/ui/Modal";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";
import { ReservationForm } from "../components/Reservations/ReservationForm";
import {
  fetchReservations,
  createReservation,
  cancelReservation,
} from "../services/reservationService";
import { fetchTables } from "../services/tableService";
import type { CreateReservationInput, Reservation, ReservationStatus } from "shared-types";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";

const STATUS_BADGE: Record<ReservationStatus, { label: string; variant: "success" | "danger" | "neutral" }> = {
  CONFIRMED: { label: "Confirmed", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
  COMPLETED: { label: "Completed", variant: "neutral" },
};

export function Reservations() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const today = new Date().toISOString().split("T")[0];
  const [filterDate, setFilterDate] = useState(today);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [serverError, setServerError] = useState("");

  const { data: reservations = [], isLoading } = useQuery({
    queryKey: ["reservations", user?.branchId, filterDate],
    queryFn: () => fetchReservations(filterDate),
  });

  const { data: tables = [] } = useQuery({
    queryKey: ["tables", user?.branchId],
    queryFn: fetchTables,
  });

  const createMutation = useMutation({
    mutationFn: createReservation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reservations", user?.branchId] });
      setIsCreateOpen(false);
      setServerError("");
    },
    onError: (err: Error) => {
      setServerError(err.message);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: cancelReservation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reservations", user?.branchId] });
      setCancellingId(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  function handleCreateSubmit(data: CreateReservationInput) {
    setServerError("");
    createMutation.mutate(data);
  }

  const columns: Column<Reservation>[] = [
    { key: "customerName", header: "Customer Name" },
    {
      key: "phoneNumber",
      header: "Phone",
      render: (r) => r.phoneNumber,
    },
    {
      key: "table",
      header: "Table #",
      render: (r) => `Table ${r.table.tableNumber}`,
    },
    {
      key: "numberOfGuests",
      header: "Guests",
      render: (r) => r.numberOfGuests,
    },
    {
      key: "reservationDate",
      header: "Date / Time",
      render: (r) => new Date(r.reservationDate).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const badge = STATUS_BADGE[r.status as ReservationStatus] ?? STATUS_BADGE.CONFIRMED;
        return <Badge variant={badge.variant}>{badge.label}</Badge>;
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        r.status === "CONFIRMED" ? (
          <button
            onClick={() => setCancellingId(r.id)}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            Cancel
          </button>
        ) : null,
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Reservations</h1>
          <p className="mt-1 text-sm text-secondary-600">Manage table reservations.</p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
        >
          Create Reservation
        </button>
      </div>

      <div className="mb-4">
        <label htmlFor="dateFilter" className="text-sm font-medium text-secondary-700 mr-2">
          Filter by date:
        </label>
        <input
          id="dateFilter"
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="rounded-md border border-secondary-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-secondary-500">Loading reservations...</div>
      ) : (
        <div className="bg-white rounded-lg border border-secondary-200">
          <DataTable
            columns={columns}
            data={reservations}
            keyExtractor={(r) => r.id}
            emptyMessage="No reservations for this date"
          />
        </div>
      )}

      <Modal isOpen={isCreateOpen} onClose={() => { setIsCreateOpen(false); setServerError(""); }} title="Create Reservation" size="md">
        {serverError && (
          <div className="mb-4 p-3 rounded-md bg-red-50 text-red-700 text-sm" role="alert">
            {serverError}
          </div>
        )}
        <ReservationForm
          tables={tables.filter((t) => t.status === "AVAILABLE")}
          onSubmit={handleCreateSubmit}
          onCancel={() => { setIsCreateOpen(false); setServerError(""); }}
          isLoading={createMutation.isPending}
        />
      </Modal>

      <Modal isOpen={!!cancellingId} onClose={() => setCancellingId(null)} title="Cancel Reservation">
        <div className="space-y-4">
          <p className="text-sm text-secondary-600">
            Are you sure you want to cancel this reservation?
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCancellingId(null)}
              className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-lg hover:bg-secondary-200 transition-colors"
            >
              Keep Reservation
            </button>
            <button
              type="button"
              onClick={() => cancellingId && cancelMutation.mutate(cancellingId)}
              disabled={cancelMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Cancel Reservation"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
