# Spec F07: Reports (Admin Panel)

## 1. Dependencies
- Backend Phase 8 (Reports) complete
- Backend endpoints: `GET /reports/daily-sales`, `GET /reports/top-items`, `GET /reports/stock-alerts`, `GET /reports/branches-comparison`
- Recharts library installed

## 2. Pages

| Page | Route | Roles |
|------|-------|-------|
| Reports | `/reports` | BRANCH_MANAGER, SUPER_ADMIN |

## 3. Reports Page

### Components
```typescript
// pages/Reports.tsx
```

**Sections:**
- **Date Range Picker** (top of page) — default: today
- **Daily Sales Line Chart** — Recharts `LineChart`
- **Top Items Bar Chart** — Recharts `BarChart`
- **Stock Alerts Table** — items below threshold (for BRANCH_MANAGER)
- **Branches Comparison** (SUPER_ADMIN only) — `BarChart` comparing branches

### 3.1 Daily Sales Chart
```tsx
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

// Data shape from API:
interface DailySalesData {
  date: string;
  totalSales: number;
  orderCount: number;
}
```
- X-axis: time (hourly or daily)
- Y-axis: sales amount
- Tooltip shows: date, total sales, order count
- **Empty state:** Show a subtle placeholder chart with "No data for this date" — not just blank space

### 3.2 Top Items Chart
```tsx
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

// Data shape from API:
interface TopItemData {
  menuItemName: string;
  totalQuantitySold: number;
  totalRevenue: number;
}
```
- X-axis: item names
- Y-axis: quantity sold
- Top 10 items only

### 3.3 Stock Alerts (Table)
- Reuse same component from Inventory page but read-only
- Show items where `quantityInStock < reorderThreshold`
- Visual: red highlight on quantity column

### 3.4 Branches Comparison (Super Admin Only)
- Fetched using `useQuery(['branches-comparison', startDate, endDate])`
- Bar chart: each branch a bar, Y-axis: sales
- Replaces/augments the Branches table in BranchesOverview

## 4. React Query
```typescript
// Queries
useQuery(['daily-sales', branchId, date], () => fetchDailySales(branchId, date))
useQuery(['top-items', branchId, range], () => fetchTopItems(branchId, range))
useQuery(['stock-alerts', branchId], () => fetchStockAlerts(branchId))
useQuery(['branches-comparison', startDate, endDate], () => fetchBranchesComparison(startDate, endDate), {
  enabled: user.role === 'SUPER_ADMIN'
})
```

## 5. Required Tests

| Test | Description |
|------|-------------|
| Line chart renders with data | Vitest + RTL |
| Empty state shows "No data" placeholder | Vitest + RTL |
| Bar chart shows top items sorted | Vitest + RTL |
| Stock alerts table highlights low stock rows | Vitest + RTL |
| Branches comparison hidden for BRANCH_MANAGER | Vitest + RTL |
| SUPER_ADMIN sees comparison chart | Vitest + RTL |
