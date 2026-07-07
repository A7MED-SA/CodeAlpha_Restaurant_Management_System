import { Badge } from "../ui/Badge";
import type { Table } from "../../services/tableService";

interface TableMapProps {
  tables: Table[];
  onSelect: (table: Table) => void;
  selectedId?: string;
}

const statusConfig: Record<
  Table["status"],
  { bg: string; border: string; label: string; badge: "success" | "danger" | "warning" }
> = {
  AVAILABLE: { bg: "bg-emerald-50/30", border: "border-emerald-200", label: "Available", badge: "success" },
  OCCUPIED: { bg: "bg-red-50/30", border: "border-red-200", label: "Occupied", badge: "danger" },
  RESERVED: { bg: "bg-amber-50/30", border: "border-amber-200", label: "Reserved", badge: "warning" },
};

export function TableMap({ tables, onSelect, selectedId }: TableMapProps) {
  if (tables.length === 0) {
    return (
      <div className="text-center py-16">
        <svg className="mx-auto h-10 w-10 text-secondary-300" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
        </svg>
        <p className="mt-2 text-sm text-secondary-400">No tables yet. Add your first table to get started.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
      {tables.map((table) => {
        const config = statusConfig[table.status];
        const isSelected = table.id === selectedId;
        return (
          <button
            key={table.id}
            onClick={() => onSelect(table)}
            className={`p-4 border text-center transition-pharaoh cursor-pointer ${config.bg} ${
              isSelected
                ? `${config.border} ring-2 ring-primary-500 shadow-md`
                : `${config.border} hover:shadow-md`
            }`}
          >
            <div className="text-2xl font-serif font-bold text-secondary-900">
              {table.tableNumber}
            </div>
            <div className="text-xs text-secondary-400 mt-1">
              Seats {table.capacity}
            </div>
            <div className="mt-2">
              <Badge variant={config.badge}>{config.label}</Badge>
            </div>
          </button>
        );
      })}
    </div>
  );
}
