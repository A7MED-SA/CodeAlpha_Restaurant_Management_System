interface CategoryTabsProps {
  categories: string[];
  active: string;
  onChange: (category: string) => void;
}

export function CategoryTabs({ categories, active, onChange }: CategoryTabsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none border-b-2 border-secondary-300/40">
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => onChange(category)}
          className={`min-h-[44px] whitespace-nowrap px-4 py-2 text-xs uppercase tracking-widest font-bold transition-all duration-300 cursor-pointer ${
            active === category
              ? "border-b-2 border-primary-600 text-primary-700 bg-primary-50/30"
              : "border-b-2 border-transparent text-secondary-500 hover:text-secondary-800 hover:bg-secondary-100/30"
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
