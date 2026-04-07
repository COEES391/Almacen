
'use client';

import { useState } from 'react';
import { StatsCard } from '@/components/dashboard/stats-card';
import { StockTable } from '@/components/dashboard/stock-table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { products, stockLogs } from '@/lib/data';
import { Package, PackageMinus, PackagePlus } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { useRole } from "@/lib/role-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ProductForm } from "@/components/products/product-form";

export default function DashboardPage() {
    const { role } = useRole();
    const totalProducts = products.length;
    const lowStockItems = products.filter(p => p.locations.some(l => l.quantity < 20)).length;
    const stockInCount = stockLogs.filter(l => l.type === 'in').length;
    const stockOutCount = stockLogs.filter(l => l.type === 'out').length;

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

    const handleEditProduct = (product: Product) => {
        if (role === 'Empleado') return;
        setSelectedProduct(product);
        setIsDialogOpen(true);
    };

    const handleDialogClose = (open: boolean) => {
        if (!open) {
            setSelectedProduct(null);
        }
        setIsDialogOpen(open);
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatsCard title="Productos totales" value={totalProducts.toString()} icon={Package} />
                <StatsCard title="Artículos con poco stock" value={lowStockItems.toString()} icon={PackageMinus} description="Artículos con menos de 20 unidades" />
                <StatsCard title="Registros de entrada" value={stockInCount.toString()} icon={PackagePlus} />
                <StatsCard title="Registros de salida" value={stockOutCount.toString()} icon={PackageMinus} />
            </div>

            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Inventario actual</CardTitle>
                        <CardDescription>Una lista de todos los productos actualmente en stock.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <StockTable products={products} onEdit={handleEditProduct} role={role} />
                    </CardContent>
                </Card>

                {role === 'Empleado' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Información de Sesión</CardTitle>
                            <CardDescription>Resumen de permisos actuales para el equipo operativo.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                                    <span className="text-sm font-medium">Estado de acceso</span>
                                    <span className="text-xs font-bold text-green-600 uppercase">Activo</span>
                                </div>
                                <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                                    <span className="text-sm font-medium">Permisos de Edición</span>
                                    <span className="text-xs font-bold text-destructive uppercase">Deshabilitado</span>
                                </div>
                                <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                                    <span className="text-sm font-medium">Visualización de Stock</span>
                                    <span className="text-xs font-bold text-green-600 uppercase">Habilitado</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

             <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Editar Producto</DialogTitle>
                        <DialogDescription>
                           Modifique los detalles de su producto.
                        </DialogDescription>
                    </DialogHeader>
                    <ProductForm 
                        product={selectedProduct} 
                        onSuccess={() => setIsDialogOpen(false)} 
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}
