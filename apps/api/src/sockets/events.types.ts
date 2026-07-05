export interface ServerToClientEvents {
  'order:new': (payload: {
    orderId: string;
    tableNumber: number;
    items: Array<{ menuItemName: string; quantity: number }>;
    status: string;
  }) => void;

  'order:statusUpdated': (payload: {
    orderId: string;
    newStatus: string;
    tableNumber: number;
  }) => void;

  'inventory:lowStock': (payload: {
    itemName: string;
    quantityInStock: number;
    threshold: number;
    branchId: string;
  }) => void;

  'table:statusChanged': (payload: {
    tableId: string;
    status: string;
    tableNumber: number;
  }) => void;
}

export interface ClientToServerEvents {
}

export interface SocketAuthPayload {
  branchId: string;
  role: 'SUPER_ADMIN' | 'BRANCH_MANAGER' | 'WAITER' | 'KITCHEN';
}
