import { useAuth } from "../../hooks/useAuth";
import { BranchSelector } from "./BranchSelector";

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-14 items-center justify-between border-b border-secondary-200 bg-white/80 backdrop-blur-sm px-6 sticky top-0 z-10">
      <BranchSelector />
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-secondary-700">{user?.name}</span>
        <button
          onClick={logout}
          className="btn-ghost cursor-pointer text-xs py-1.5 px-3"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
