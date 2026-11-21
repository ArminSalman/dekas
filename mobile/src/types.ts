export interface WaiterProfile {
  restaurantId: string;
  restaurantName: string;
  waiterId: string;
  waiterName: string;
  active: boolean;
}
export interface WaiterOrder {
  id: string;
  tableId: number;
  status: 'pending' | 'queued' | 'preparing' | 'ready';
  items: { productId: string; name: string; quantity: number; unitPrice: number }[];
  createdAt: number;
}
export interface WaiterSnapshot {
  restaurantId: string;
  restaurantName: string;
  waiter: { id: string; name: string };
  tables: { id: number; seats: number; area: string }[];
  orders: WaiterOrder[];
  calls: { id: string; tableId: number; createdAt: number }[];
}
export interface WaiterCommand { type: 'approve' | 'serve' | 'resolveCall'; id: string; expected?: string }
