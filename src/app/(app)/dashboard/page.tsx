
'use client';

import { useState } from 'react';
import { StatsCard } from '@/components/dashboard/stats-card';
import { StockTable } from '@/components/dashboard/stock-table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { products, stockLogs } from '@/lib/data';
import { Package, PackageMinus, PackagePlus, ShieldAlert } from 'lucide-react';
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

            {role === 'Admin' ? (
                <Card>
                    <CardHeader>
                        <CardTitle>Inventario actual</CardTitle>
                        <CardDescription>Una lista de todos los productos actualmente en stock.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <StockTable products={products} onEdit={handleEditProduct} role={role} />
                    </CardContent>
                </Card>
            ) : (
                <Card className="bg-muted/30 border-dashed">
                    <CardContent className="flex flex-col items-center justify-center p-12 text-center gap-4">
                        <ShieldAlert className="h-12 w-12 text-muted-foreground/50" />
                        <div className="space-y-1">
                            <p className="font-bold text-muted-foreground">Vista de Resumen Habilitada</p>
                            <p className="text-sm text-muted-foreground">Como Empleado, solo tienes acceso a las estadísticas generales del tablero.</p>
                        </div>
                    </CardContent>
                </Card>
            )}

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
