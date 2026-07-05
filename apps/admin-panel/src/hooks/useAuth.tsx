import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { UserRole } from "shared-types";
import apiClient from "../services/apiClient";
import { decodeJwt, isTokenExpired } from "../utils/jwt";

interface User {
  id: string;
  role: UserRole;
  branchId?: string;
  name: string;
}

interface AuthContext {
  user: User | null;
  login: (email: string, password: string) => Promise<User | undefined>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContext | null>(null);

const ROLE_LANDING: Record<UserRole, string> = {
  SUPER_ADMIN: "/dashboard",
  BRANCH_MANAGER: "/dashboard",
  WAITER: "/tables",
  KITCHEN: "/kitchen",
};

function getStoredUser(): User | null {
  const token = localStorage.getItem("accessToken");
  if (!token) return null;
  if (isTokenExpired(token)) {
    localStorage.removeItem("accessToken");
    return null;
  }
  const payload = decodeJwt(token);
  if (!payload) return null;
  return {
    id: payload.id,
    role: payload.role,
    branchId: payload.branchId,
    name: payload.name,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getStoredUser);
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data } = await apiClient.post("/auth/login", {
        email,
        password,
      });
      const accessToken = data.data.accessToken;
      localStorage.setItem("accessToken", accessToken);
      const payload = decodeJwt(accessToken);
      if (payload) {
        const u = {
          id: payload.id,
          role: payload.role,
          branchId: payload.branchId,
          name: payload.name,
        };
        setUser(u);
        return u;
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("selectedBranchId");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { ROLE_LANDING };
