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
      <div className="flex min-h-screen items-center justify-center bg-sand-stone bg-hieroglyph-pattern p-6">
        <div className="pharaoh-card-luxury max-w-sm w-full p-8 text-center animate-scale-up">
          <p className="text-xs uppercase tracking-widest font-bold text-red-600 mb-2">Notice</p>
          <p className="text-sm font-medium text-secondary-700 leading-relaxed">
            Unable to reveal the royal menu. Please try again.
          </p>
        </div>
      </div>
    );
  }

  const categories = ["All", ...menu.categories];
  const filteredItems =
    activeCategory === "All"
      ? menu.items
      : menu.items.filter((item) => item.category === activeCategory);

  return (
    <div className="min-h-screen bg-sand-stone bg-hieroglyph-pattern animate-slide-up">
      <header className="bg-sand-stone/90 backdrop-blur-md sticky top-0 z-10 border-b-2 border-primary-500/20 shadow-xs">
        <div className="mx-auto max-w-3xl px-4 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-serif font-bold text-secondary-900 tracking-widest uppercase">
              {menu.branchName}
            </h1>
            <p className="text-xs uppercase tracking-widest font-bold text-primary-600 mt-1">
              Table {menu.tableName}
            </p>
          </div>
          <svg className="h-8 w-8 text-royal-gold animate-pulse" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.015A3.001 3.001 0 0021 9.349M12 3v3" />
          </svg>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 space-y-6">
        <CategoryTabs
          categories={categories}
          active={activeCategory}
          onChange={setActiveCategory}
        />
        <div className="space-y-4">
          {filteredItems.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      </main>
    </div>
  );
}