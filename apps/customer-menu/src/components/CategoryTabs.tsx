interface CategoryTabsProps {
  categories: string[];
  active: string;
  onChange: (category: string) => void;
}

export function CategoryTabs({ categories, active, onChange }: CategoryTabsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => onChange(category)}
          className={`min-h-[44px] whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            active === category
              ? "bg-primary-600 text-white"
              : "bg-white text-secondary-600 hover:bg-secondary-100"
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
