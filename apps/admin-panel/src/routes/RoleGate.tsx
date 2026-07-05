import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { UserRole } from "shared-types";
import { useAuth } from "../hooks/useAuth";

interface Props {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function RoleGate({ allowedRoles, children }: Props) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
