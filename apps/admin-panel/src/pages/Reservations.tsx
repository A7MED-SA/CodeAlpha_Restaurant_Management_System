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
            className="text-xs font-semibold text-crimson hover:text-red-800 transition-pharaoh cursor-pointer"
          >
            Cancel
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-8 animate-reveal-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-secondary-900">Reservations</h1>
          <p className="text-sm text-secondary-500 mt-1">Manage table reservations.</p>
          <div className="h-0.5 w-10 bg-primary-500 mt-3" />
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="btn-royal cursor-pointer"
        >
          Create Reservation
        </button>
      </div>

      <div className="flex items-center">
        <label htmlFor="dateFilter" className="text-xs font-semibold text-secondary-500 uppercase tracking-wider mr-3">
          Filter by date:
        </label>
        <input
          id="dateFilter"
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="px-3 py-1.5 text-sm"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-secondary-500 font-medium animate-pulse">Loading reservations...</div>
      ) : (
        <div className="stela-card overflow-hidden">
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
          <div className="rounded-none border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 uppercase tracking-wider mb-4" role="alert">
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
          <p className="text-sm text-secondary-700 font-medium">
            Are you sure you want to cancel this reservation?
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCancellingId(null)}
              className="btn-ghost cursor-pointer"
            >
              Keep Reservation
            </button>
            <button
              type="button"
              onClick={() => cancellingId && cancelMutation.mutate(cancellingId)}
              disabled={cancelMutation.isPending}
              className="btn-danger cursor-pointer disabled:opacity-50"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Cancel Reservation"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
