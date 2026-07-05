import type { PublicMenuItem } from "../services/publicMenuClient";

interface MenuItemCardProps {
  item: PublicMenuItem;
}

export function MenuItemCard({ item }: MenuItemCardProps) {
  return (
    <div className="flex items-start gap-4 rounded-lg bg-white p-4 shadow-sm">
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.name}
          loading="lazy"
          className="h-16 w-16 rounded-md object-cover"
        />
      )}
      <div className="flex-1">
        <h3 className="font-medium text-secondary-900">{item.name}</h3>
        {item.description && (
          <p className="mt-1 text-sm text-secondary-500">{item.description}</p>
        )}
        <p className="mt-2 font-semibold text-primary-600">
          ${item.price.toFixed(2)}
        </p>
      </div>
      {!item.isAvailable && (
        <span className="rounded-full bg-red-100 px-2 py-1 text-xs text-red-600">
          Unavailable
        </span>
      )}
    </div>
  );
}
