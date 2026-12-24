
export type ProductLocation = {
  warehouse: string;
  quantity: number;
  unit: 'Pieza' | 'Caja' | 'Garrafa' | 'Cubeta' | 'Tambo';
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  supplier: string;
  lastUpdated: string;
  locations: ProductLocation[];
  imageUrl?: string;
  imageHint?: string;
  minStockThreshold?: number;
  maxStockThreshold?: number;
};

export type StockLog = {
  id: string;
  productId: string;
  productName: string;
  type: 'in' | 'out';
  quantity: number;
  unit?: string;
  date: string;
  actor: string; // Supplier for 'in', Destination for 'out'
  observations?: string;
  vehicle?: string;
  orderNumber?: string;
  unitPrice?: number;
  totalPrice?: number;
  warehouse?: string;
  sku?: string;
  viaSalida?: string;
  driverName?: string;
  licensePlates?: string;
  address?: string;
  phone?: string;
};

export type User = {
  id: string;
  name: string;
  username: string;
  role: 'Admin' | 'Empleado';
  password?: string;
  updatedAt?: string;
};
