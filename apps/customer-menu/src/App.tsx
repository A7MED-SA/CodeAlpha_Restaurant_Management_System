import { Routes, Route } from "react-router-dom";
import { MenuView } from "./pages/MenuView";
import { NotFound } from "./pages/NotFound";

export default function App() {
  return (
    <Routes>
      <Route path="/menu/:qrToken" element={<MenuView />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
