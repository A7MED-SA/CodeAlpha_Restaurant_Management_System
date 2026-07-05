import { useAuth } from "../../hooks/useAuth";
import { BranchSelector } from "./BranchSelector";

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between border-b border-secondary-200 bg-white px-6">
      <BranchSelector />
      <div className="flex items-center gap-4">
        <span className="text-sm text-secondary-600">{user?.name}</span>
        <button
          onClick={logout}
          className="cursor-pointer rounded-md bg-secondary-100 px-4 py-2 text-sm font-medium text-secondary-700 transition-colors hover:bg-secondary-200"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
