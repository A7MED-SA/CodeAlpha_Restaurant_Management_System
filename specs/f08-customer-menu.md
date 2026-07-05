# Spec F08: Customer Menu App (Frontend #2)

## 1. Dependencies
- Backend Phase 4 (Tables & QR) complete — `qrToken` generation exists
- Backend endpoint: `GET /api/v1/menu/public/:qrToken`

## 2. Overview
A lightweight, read-only public app opened when a customer scans a QR code on their table.

**Key principles:**
- No authentication
- No write operations
- No Socket.io
- No React Query
- Smallest possible bundle size
- Fast load on mobile networks

## 3. Pages

| Page | Route | Description |
|------|-------|-------------|
| Menu View | `/menu/:qrToken` | Displays menu items grouped by category |
| Not Found | `/not-found` | Shown when qrToken is invalid |

## 4. MenuView Page

### Full Code (PRD §11.5)
```tsx
// pages/MenuView.tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchPublicMenu } from '../services/publicMenuClient';
import type { PublicMenuResponse } from '../types';

export default function MenuView(): JSX.Element {
  const { qrToken } = useParams<{ qrToken: string }>();
  const [menu, setMenu] = useState<PublicMenuResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!qrToken) return;
    fetchPublicMenu(qrToken)
      .then(setMenu)
      .catch(() => setError('This table does not exist, or the link is invalid'))
      .finally(() => setLoading(false));
  }, [qrToken]);

  if (loading) return <LoadingSkeleton />;
  if (error) return <NotFound message={error} />;
  if (!menu) return null;

  return (
    <div className="max-w-md mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">{menu.branchName}</h1>
      <CategoryTabs categories={menu.categories} />
      {menu.categories.map(category => (
        <CategorySection key={category} name={category}>
          {menu.items
            .filter(item => item.category === category)
            .map(item => <MenuItemCard key={item.id} item={item} />)}
        </CategorySection>
      ))}
    </div>
  );
}
```

## 5. Components

### 5.1 CategoryTabs
```typescript
// components/CategoryTabs.tsx
```
- Horizontal scrollable tabs
- Active tab highlighted
- Smooth scroll to section on tap

### 5.2 MenuItemCard
```typescript
// components/MenuItemCard.tsx
interface MenuItemCardProps {
  item: {
    id: string;
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
    category: string;
  };
}
```
- Image (with `loading="lazy"` for performance)
- Name, description (truncated), price
- Clean card layout, mobile-optimized

### 5.3 LoadingSkeleton
- Skeleton placeholders matching card layout
- Prevents layout shift on load

### 5.4 NotFound
```typescript
// pages/NotFound.tsx
```
- Friendly message: "This table does not exist, or the link is invalid. Please ask a staff member for assistance."
- No technical terms like "qrToken" shown to customer

## 6. API Call

```typescript
// services/publicMenuClient.ts
const API_URL = import.meta.env.VITE_API_URL;

interface PublicMenuResponse {
  branchName: string;
  branchAddress: string;
  categories: string[];
  items: Array<{
    id: string;
    name: string;
    description: string | null;
    price: number;
    imageUrl: string | null;
    category: string;
  }>;
}

export async function fetchPublicMenu(qrToken: string): Promise<PublicMenuResponse> {
  const res = await fetch(`${API_URL}/menu/public/${qrToken}`);
  if (!res.ok) {
    if (res.status === 404) throw new Error('NOT_FOUND');
    throw new Error('SERVER_ERROR');
  }
  return res.json();
}
```

## 7. Performance Targets

| Metric | Target |
|--------|--------|
| First Contentful Paint | < 2s on 3G |
| Bundle size (gzip) | < 50KB |
| Time to interactive | < 3s on 3G |

## 8. Required Tests

| Test | Description |
|------|-------------|
| MenuView renders items grouped by category | Vitest + RTL |
| Invalid qrToken shows NotFound message | Vitest + RTL |
| Loading state shows skeleton | Vitest + RTL |
| MenuItemCard renders with lazy image | Vitest + RTL |
| CategoryTabs filters items on tap | Vitest + RTL |
