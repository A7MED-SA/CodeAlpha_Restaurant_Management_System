import { Link, useLocation } from "react-router-dom";
import type { UserRole } from "shared-types";
import { useAuth } from "../../hooks/useAuth";

interface NavItem {
  path: string;
  label: string;
  icon: string;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { path: "/dashboard", label: "Dashboard", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
  { path: "/orders", label: "Orders", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "WAITER"] },
  { path: "/kitchen", label: "Kitchen", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "KITCHEN"] },
  { path: "/tables", label: "Tables", icon: "M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6z", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "WAITER"] },
  { path: "/menu", label: "Menu", icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
  { path: "/inventory", label: "Inventory", icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
  { path: "/reports", label: "Reports", icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
  { path: "/branches", label: "Branches", icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4", roles: ["SUPER_ADMIN"] },
  { path: "/users", label: "Users", icon: "M12 4.354a4 4 0 110 7.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
  { path: "/reservations", label: "Reservations", icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "WAITER"] },
];

export function Sidebar() {
  const location = useLocation();
  const { user } = useAuth();

  const filteredItems = navItems.filter((item) =>
    item.roles.includes(user?.role ?? "WAITER")
  );

  return (
    <aside className="flex w-64 flex-col bg-granite text-white">
      <div className="flex h-16 items-center border-b border-white/10 px-5">
        <svg className="h-7 w-7 text-primary-500" viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 10c5-7 23-7 28 0" strokeLinecap="round"/>
          <path d="M5 12c4-4 18-4 22 0c-4 4-18 4-22 0z"/>
          <circle cx="16" cy="12" r="2.5" fill="currentColor" stroke="none"/>
          <path d="M16 16v4c0 1.5-2.5 1.5-2.5 0" strokeLinecap="round"/>
        </svg>
        <span className="ml-3 text-base font-serif font-semibold text-primary-200 tracking-wide">
          RMS
        </span>
      </div>
      <nav className="flex-1 py-4 px-0 space-y-0.5">
        {filteredItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 py-2.5 px-5 text-sm font-medium transition-pharaoh relative border-l-[3px] ${
                isActive
                  ? "border-primary-500 text-primary-300 bg-white/5"
                  : "border-transparent text-secondary-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <svg
                className="h-[18px] w-[18px] shrink-0 opacity-80"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
              </svg>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
