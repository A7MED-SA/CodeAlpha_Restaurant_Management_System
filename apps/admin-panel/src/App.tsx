import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./hooks/useAuth";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { RoleGate } from "./routes/RoleGate";
import { Layout } from "./components/Layout/Layout";
import { Login } from "./pages/Login";
import { Unauthorized } from "./pages/Unauthorized";
import { Dashboard } from "./pages/Dashboard";
import { OrdersBoard } from "./pages/OrdersBoard";
import { KitchenDisplay } from "./pages/KitchenDisplay";
import { Tables } from "./pages/Tables";
import { Menu } from "./pages/Menu";
import { Inventory } from "./pages/Inventory";
import { Branches } from "./pages/Branches";
import { Users } from "./pages/Users";
import { Reservations } from "./pages/Reservations";

const Reports = lazy(() =>
  import("./pages/Reports").then((m) => ({ default: m.Reports })),
);

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER"]}><Dashboard /></RoleGate>} />
                <Route
                  path="/orders"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER", "WAITER"]}>
                      <OrdersBoard />
                    </RoleGate>
                  }
                />
                <Route
                  path="/tables"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER", "WAITER"]}>
                      <Tables />
                    </RoleGate>
                  }
                />
                <Route
                  path="/menu"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER"]}>
                      <Menu />
                    </RoleGate>
                  }
                />
                <Route
                  path="/inventory"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER"]}>
                      <Inventory />
                    </RoleGate>
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER"]}>
                      <Suspense fallback={<div className="p-8 text-center text-secondary-500">Loading...</div>}>
                        <Reports />
                      </Suspense>
                    </RoleGate>
                  }
                />
                <Route
                  path="/branches"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN"]}>
                      <Branches />
                    </RoleGate>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER"]}>
                      <Users />
                    </RoleGate>
                  }
                />
                <Route
                  path="/reservations"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER", "WAITER"]}>
                      <Reservations />
                    </RoleGate>
                  }
                />
                <Route
                  path="/kitchen"
                  element={
                    <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER", "KITCHEN"]}>
                      <KitchenDisplay />
                    </RoleGate>
                  }
                />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
