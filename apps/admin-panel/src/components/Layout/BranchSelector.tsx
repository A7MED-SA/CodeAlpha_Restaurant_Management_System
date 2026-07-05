import { useEffect, useState } from "react";
import apiClient from "../../services/apiClient";
import { useAuth } from "../../hooks/useAuth";

interface Branch {
  id: string;
  name: string;
}

const STORAGE_KEY = "selectedBranchId";

export function BranchSelector() {
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selected, setSelected] = useState(() => localStorage.getItem(STORAGE_KEY) || "");

  useEffect(() => {
    if (user?.role !== "SUPER_ADMIN") return;
    apiClient
      .get<{ success: boolean; data: Branch[] }>("/branches")
      .then((res) => {
        const list: Branch[] = res.data.data;
        setBranches(list);
        if (!selected && list.length > 0) {
          const first = list[0]!.id;
          setSelected(first);
          localStorage.setItem(STORAGE_KEY, first);
        }
      })
      .catch(() => {});
  }, [user?.role]);

  if (user?.role !== "SUPER_ADMIN" || branches.length === 0) return null;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelected(id);
    localStorage.setItem(STORAGE_KEY, id);
    window.location.reload();
  };

  return (
    <select
      value={selected}
      onChange={handleChange}
      className="rounded-md border border-secondary-300 bg-white px-3 py-1.5 text-sm text-secondary-700 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
    >
      {branches.map((b) => (
        <option key={b.id} value={b.id}>
          {b.name}
        </option>
      ))}
    </select>
  );
}
