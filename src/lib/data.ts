
import type { Product, StockLog } from '@/lib/definitions';

export const products: Product[] = [
  { id: '1', name: 'Industrial Grade Screws (Box of 1000)', sku: 'IGS-1000', quantity: 150, supplier: 'Global Fasteners Inc.', lastUpdated: '2023-10-26' },
  { id: '2', name: 'Heavy Duty Work Gloves', sku: 'HDWG-001', quantity: 45, supplier: 'SafetyFirst Gear', lastUpdated: '2023-10-25' },
  { id: '3', name: 'Protective Safety Goggles', sku: 'PSG-202', quantity: 80, supplier: 'SafetyFirst Gear', lastUpdated: '2023-10-26' },
  { id: '4', name: '20V Cordless Drill Kit', sku: 'CDK-20V', quantity: 25, supplier: 'PowerTool Pro', lastUpdated: '2023-10-24' },
  { id: '5', name: '50ft Extension Cord', sku: 'EC-50FT', quantity: 120, supplier: 'ElecSupply Co.', lastUpdated: '2023-10-26' },
  { id: '6', name: 'High-Lumen LED Flashlight', sku: 'HLF-5000', quantity: 7, supplier: 'BrightForce Lights', lastUpdated: '2023-10-23' },
  { id: '7', name: 'Steel Toe Work Boots', sku: 'STWB-M10', quantity: 30, supplier: 'DuraWear', lastUpdated: '2023-10-25' },
  { id: '8', name: 'Digital Caliper', sku: 'DC-006', quantity: 15, supplier: 'MeasureRight', lastUpdated: '2023-10-22' },
];

export const stockLogs: StockLog[] = [
  { id: 'sl1', productId: '1', productName: 'Industrial Grade Screws (Box of 1000)', type: 'in', quantity: 50, date: '2023-10-26', actor: 'Global Fasteners Inc.' },
  { id: 'sl2', productId: '5', productName: '50ft Extension Cord', type: 'in', quantity: 100, date: '2023-10-26', actor: 'ElecSupply Co.' },
  { id: 'sl3', productId: '2', productName: 'Heavy Duty Work Gloves', type: 'out', quantity: 10, date: '2023-10-25', actor: 'Assembly Line 3' },
  { id: 'sl4', productId: '7', productName: 'Steel Toe Work Boots', type: 'in', quantity: 20, date: '2023-10-25', actor: 'DuraWear' },
  { id: 'sl5', productId: '4', productName: '20V Cordless Drill Kit', type: 'out', quantity: 5, date: '2023-10-24', actor: 'Maintenance Dept.' },
  { id: 'sl6', productId: '6', productName: 'High-Lumen LED Flashlight', type: 'out', quantity: 3, date: '2023-10-23', actor: 'Site Inspection Team' },
];
