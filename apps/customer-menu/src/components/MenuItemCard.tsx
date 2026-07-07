import type { PublicMenuItem } from "../services/publicMenuClient";

interface MenuItemCardProps {
  item: PublicMenuItem;
}

export function MenuItemCard({ item }: MenuItemCardProps) {
  return (
    <div className="flex items-start gap-4 p-5 pharaoh-card-luxury relative rounded-none hover:shadow-md animate-fade-in-up bg-white">
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.name}
          loading="lazy"
          className="h-20 w-20 rounded-none object-cover border-2 border-secondary-300/40 shadow-xs"
        />
      )}
      <div className="flex-1 min-w-0">
        <h3 className="font-serif font-bold text-base text-secondary-900 leading-tight uppercase tracking-wider">{item.name}</h3>
        {item.description && (
          <p className="mt-1.5 text-xs text-secondary-500 leading-relaxed line-clamp-2">{item.description}</p>
        )}
        <p className="mt-3 text-sm font-bold text-primary-600 tracking-wide">
          EGP {item.price.toFixed(2)}
        </p>
      </div>
      {!item.isAvailable && (
        <span className="rounded-none bg-red-50 border border-red-200/50 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-red-600 shrink-0">
          Unavailable
        </span>
      )}
    </div>
  );
}
