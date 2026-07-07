import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { ToastContainer } from "../ui/Toast";

export function Layout() {
  return (
    <div className="flex h-screen bg-limestone">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-8 bg-temple-floor">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
