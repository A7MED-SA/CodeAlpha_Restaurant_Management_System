import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  fetchPublicMenu,
  type PublicMenuResponse,
} from "../services/publicMenuClient";
import { CategoryTabs } from "../components/CategoryTabs";
import { MenuItemCard } from "../components/MenuItemCard";
import { LoadingSkeleton } from "../components/LoadingSkeleton";
import { NotFound } from "./NotFound";

export function MenuView() {
  const { qrToken } = useParams<{ qrToken: string }>();
  const [menu, setMenu] = useState<PublicMenuResponse | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!qrToken) return;

    fetchPublicMenu(qrToken)
      .then((data) => {
        setMenu(data);
        setActiveCategory("All");
      })
      .catch((err) => {
        if (err.message === "NOT_FOUND") {
          setError("NOT_FOUND");
        } else {
          setError("SERVER_ERROR");
        }
      })
      .finally(() => setLoading(false));
  }, [qrToken]);

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error === "NOT_FOUND") {
    return <NotFound />;
  }

  if (error === "SERVER_ERROR" || !menu) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary-50">
        <p className="text-secondary-500">
          Unable to load the menu. Please try again.
        </p>
      </div>
    );
  }

  const categories = ["All", ...menu.categories];
  const filteredItems =
    activeCategory === "All"
      ? menu.items
      : menu.items.filter((item) => item.category === activeCategory);

  return (
    <div className="min-h-screen bg-secondary-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <h1 className="text-xl font-bold text-secondary-900">
            {menu.branchName}
          </h1>
          <p className="text-sm text-secondary-500">Table {menu.tableName}</p>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        <CategoryTabs
          categories={categories}
          active={activeCategory}
          onChange={setActiveCategory}
        />
        <div className="mt-4 space-y-3">
          {filteredItems.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      </main>
    </div>
  );
}