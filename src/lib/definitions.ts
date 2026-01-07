
export type Product = {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  supplier: string;
  warehouse: string;
  lastUpdated: string;
  imageUrl?: string;
  imageHint?: string;
};

export type StockLog = {
  id: string;
  productId: string;
  productName: string;
  type: 'in' | 'out';
  quantity: number;
  date: string;
  actor: string; // Supplier for 'in', Destination for 'out'
};
