
'use client';

import { useState } from 'react';
import { StatsCard } from '@/components/dashboard/stats-card';
import { StockTable } from '@/components/dashboard/stock-table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Package, PackageMinus, AlertTriangle, Loader2 } from 'lucide-react';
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
    const db = useFirestore();

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsData, isLoading } = useCollection<Product>(productsQuery);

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
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const products = productsData || [];
    const totalProducts = products.length;
    
    // Artículos con poco stock (umbral de advertencia general)
    const lowStockItems = products.filter(p => {
        const totalStock = p.locations.reduce((sum, l) => sum + l.quantity, 0);
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 20;
        return totalStock <= threshold;
    }).length;

    // Alertas Activas (umbral crítico configurado)
    const activeAlertsCount = products.filter(p => {
        const totalStock = p.locations.reduce((sum, l) => sum + l.quantity, 0);
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold;
    }).length;
    
    return (
        <div className="flex flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <StatsCard 
                    title="Productos totales" 
                    value={totalProducts.toString()} 
                    icon={Package} 
                />
                <StatsCard 
                    title="Artículos con poco stock" 
                    value={lowStockItems.toString()} 
                    icon={PackageMinus} 
                    description="Basado en umbrales de advertencia" 
                />
                <StatsCard 
                    title="Alertas Activas" 
                    value={activeAlertsCount.toString()} 
                    icon={AlertTriangle} 
                    description="Requieren atención inmediata"
                />
            </div>

            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Inventario actual</CardTitle>
                        <CardDescription>Una lista de todos los productos sincronizados desde Firestore.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <StockTable products={products} onEdit={handleEditProduct} role={role} />
                    </CardContent>
                </Card>
            </div>

             <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Editar Producto</DialogTitle>
                        <DialogDescription>
                           Modifique los detalles de su producto. Los cambios se guardarán en la nube.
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
