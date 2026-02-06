
import type { Product, StockLog, User } from '@/lib/definitions';

export const products: Product[] = [
  { 
    id: '1', 
    name: 'Aceite de Motor Sintético 5W-30 (5L)', 
    sku: 'SYNTH-5W30-5L', 
    supplier: 'Lubri-World', 
    lastUpdated: '2023-10-26', 
    imageUrl: 'https://picsum.photos/seed/oil/400/400', 
    imageHint: 'oil bottle',
    locations: [
      { warehouse: 'Almacén Principal', quantity: 100 },
      { warehouse: 'Almacén Secundario', quantity: 50 }
    ]
  },
  { 
    id: '2', 
    name: 'Filtro de Aceite', 
    sku: 'OIL-FILTER-001', 
    supplier: 'AutoParts Pro', 
    lastUpdated: '2023-10-25', 
    imageUrl: 'https://picsum.photos/seed/filter/400/400', 
    imageHint: 'oil filter',
    locations: [
      { warehouse: 'Estantería B', quantity: 45 }
    ]
  },
  { 
    id: '3', 
    name: 'Líquido de Frenos DOT 4 (1L)', 
    sku: 'BRAKE-DOT4-1L', 
    supplier: 'AutoParts Pro', 
    lastUpdated: '2023-10-26', 
    imageUrl: 'https://picsum.photos/seed/brake-fluid/400/400', 
    imageHint: 'fluid bottle',
    locations: [
      { warehouse: 'Almacén Principal', quantity: 80 }
    ] 
  },
  { 
    id: '4', 
    name: 'Pastillas de Freno Cerámicas (Juego)', 
    sku: 'CERAM-PAD-KIT', 
    supplier: 'BrakeSafe', 
    lastUpdated: '2023-10-24', 
    imageUrl: 'https://picsum.photos/seed/brake-pads/400/400', 
    imageHint: 'brake pads',
    locations: [
      { warehouse: 'Estantería C', quantity: 15 },
      { warehouse: 'Taller', quantity: 10 }
    ]
  },
  { 
    id: '5', 
    name: 'Refrigerante/Anticongelante (Galón)', 
    sku: 'COOL-ANTI-1G', 
    supplier: 'Cool-Stream', 
    lastUpdated: '2023-10-26', 
    imageUrl: 'https://picsum.photos/seed/coolant/400/400', 
    imageHint: 'coolant jug',
    locations: [
      { warehouse: 'Zona de Químicos', quantity: 120 }
    ]
  },
  { 
    id: '6', 
    name: 'Bujías de Iridio (Paquete de 4)', 
    sku: 'IRID-SPARK-4PK', 
    supplier: 'Sparky Plugs', 
    lastUpdated: '2023-10-23', 
    imageUrl: 'https://picsum.photos/seed/spark-plugs/400/400', 
    imageHint: 'spark plugs',
    locations: [
      { warehouse: 'Estantería B', quantity: 7 }
    ]
  },
  { 
    id: '7', 
    name: 'Limpiaparabrisas (22 pulgadas)', 
    sku: 'WIPER-22IN', 
    supplier: 'ClearView', 
    lastUpdated: '2023-10-25', 
    imageUrl: 'https://picsum.photos/seed/wiper/400/400', 
    imageHint: 'wiper blade',
    locations: [
      { warehouse: 'Almacén Secundario', quantity: 30 }
    ]
  },
  { 
    id: '8', 
    name: 'Grasa Lubricante Multiusos', 
    sku: 'LUBE-GREASE-TUBE', 
    supplier: 'Lubri-World', 
    lastUpdated: '2023-10-22', 
    imageUrl: 'https://picsum.photos/seed/grease/400/400', 
    imageHint: 'grease tube',
    locations: [
      { warehouse: 'Zona de Químicos', quantity: 15 }
    ]
  },
];

export const stockLogs: StockLog[] = [
  { id: 'sl1', productId: '1', productName: 'Aceite de Motor Sintético 5W-30 (5L)', type: 'in', quantity: 50, date: '2023-10-26', actor: 'Lubri-World' },
  { id: 'sl2', productId: '5', productName: 'Refrigerante/Anticongelante (Galón)', type: 'in', quantity: 100, date: '2023-10-26', actor: 'Cool-Stream' },
  { id: 'sl3', productId: '2', productName: 'Filtro de Aceite', type: 'out', quantity: 10, date: '2023-10-25', actor: 'Taller 3', orderNumber: '2023-1', vehicle: 'Camioneta #4' },
  { id: 'sl4', productId: '7', productName: 'Limpiaparabrisas (22 pulgadas)', type: 'in', quantity: 20, date: '2023-10-25', actor: 'ClearView' },
  { id: 'sl5', productId: '4', productName: 'Pastillas de Freno Cerámicas (Juego)', type: 'out', quantity: 5, date: '2024-10-24', actor: 'Taller de Mantenimiento', orderNumber: '2024-1', vehicle: 'Torton-10' },
  { id: 'sl6', productId: '6', productName: 'Bujías de Iridio (Paquete de 4)', type: 'out', quantity: 3, date: '2024-10-23', actor: 'Equipo de Inspección', orderNumber: '2024-2', vehicle: 'Servicio #1' },
];

export const users: User[] = [
    { id: '1', name: 'Admin', username: 'admin', role: 'Admin' },
    { id: '2', name: 'Juan Pérez', username: 'jperez', role: 'Empleado' },
    { id: '3', name: 'María García', username: 'mgarcia', role: 'Empleado' },
];
