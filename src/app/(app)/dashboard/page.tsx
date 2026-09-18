'use client';

import { useState, useEffect } from 'react';
import { StatsCard } from '@/components/dashboard/stats-card';
import { StockTable } from '@/components/dashboard/stock-table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Package, PackageMinus, AlertTriangle, Loader2, AlertCircle, Info } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function DashboardPage() {
    const { role } = useRole();
    const db = useFirestore();

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsData, isLoading } = useCollection<Product>(productsQuery);

    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [isAlertsDialogOpen, setIsAlertsDialogOpen] = useState(false);
    const [isLowStockDialogOpen, setIsLowStockDialogOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

    // Sistema de restauración de interactividad al cerrar diálogos
    useEffect(() => {
        if (!isEditDialogOpen && !isAlertsDialogOpen && !isLowStockDialogOpen) {
            document.body.style.pointerEvents = 'auto';
        }
    }, [isEditDialogOpen, isAlertsDialogOpen, isLowStockDialogOpen]);

    const handleEditProduct = (product: Product) => {
        setSelectedProduct(product);
        setIsEditDialogOpen(true);
    };

    const handleOpenEditChange = (open: boolean) => {
        setIsEditDialogOpen(open);
        if (!open) {
            // Reinicio inmediato de estado
            setSelectedProduct(null);
            document.body.style.pointerEvents = 'auto';
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const products = productsData || [];
    
    const lowStockProducts = products.filter(p => {
        const totalStock = p.locations.reduce((sum, l) => sum + l.quantity, 0);
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 20;
        const criticalThreshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold && totalStock > criticalThreshold;
    });

    const activeAlerts = products.filter(p => {
        const totalStock = p.locations.reduce((sum, l) => sum + l.quantity, 0);
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold;
    });
    
    return (
        <div className="flex flex-col gap-6">
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                <StatsCard 
                    title="Productos totales" 
                    value={products.length.toString()} 
                    icon={Package} 
                />
                <StatsCard 
                    title="Artículos con poco stock" 
                    value={lowStockProducts.length.toString()} 
                    icon={PackageMinus} 
                    description="Basado en umbrales" 
                    onClick={() => lowStockProducts.length > 0 && setIsLowStockDialogOpen(true)}
                />
                <StatsCard 
                    title="Alertas Activas" 
                    value={activeAlerts.length.toString()} 
                    icon={AlertTriangle} 
                    description="Atención inmediata"
                    urgent={activeAlerts.length > 0}
                    onClick={() => activeAlerts.length > 0 && setIsAlertsDialogOpen(true)}
                />
            </div>

            <div className="grid gap-6">
                <Card className="overflow-hidden">
                    <CardHeader>
                        <CardTitle>Inventario actual</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">Lista sincronizada en tiempo real desde Firestore.</CardDescription>
                    </CardHeader>
                    <CardContent className="px-0 sm:px-6">
                        <StockTable products={products} onEdit={handleEditProduct} role={role} />
                    </CardContent>
                </Card>
            </div>

             <Dialog open={isEditDialogOpen} onOpenChange={handleOpenEditChange}>
                <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Editar Producto</DialogTitle>
                        <DialogDescription>
                           Modifique los detalles. Sincronización automática activa.
                        </DialogDescription>
                    </DialogHeader>
                    {isEditDialogOpen && (
                      <ProductForm 
                          key={selectedProduct?.id || 'edit-form'}
                          product={selectedProduct} 
                          onSuccess={() => handleOpenEditChange(false)} 
                      />
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={isLowStockDialogOpen} onOpenChange={setIsLowStockDialogOpen}>
                <DialogContent className="w-[95vw] sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-amber-600">
                            <Info className="h-5 w-5" />
                            Poco Stock
                        </DialogTitle>
                        <DialogDescription>
                            Productos próximos a niveles críticos.
                        </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] pr-4">
                        <div className="space-y-4 py-4">
                            {lowStockProducts.map(product => {
                                const totalStock = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                                const firstUnit = product.locations[0]?.unit || 'unidades';
                                return (
                                    <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg bg-amber-500/5 border-amber-500/20">
                                        <div className="space-y-1">
                                            <p className="font-bold text-sm truncate max-w-[150px] sm:max-w-none">{product.name}</p>
                                            <p className="text-[10px] text-muted-foreground font-mono">SKU: {product.sku}</p>
                                        </div>
                                        <div className="text-right">
                                            <Badge variant="secondary" className="mb-1 bg-amber-500 text-white hover:bg-amber-600 text-[10px]">
                                                {totalStock} {firstUnit}
                                            </Badge>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>

            <Dialog open={isAlertsDialogOpen} onOpenChange={setIsAlertsDialogOpen}>
                <DialogContent className="w-[95vw] sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <AlertCircle className="h-5 w-5" />
                            Stock Crítico
                        </DialogTitle>
                        <DialogDescription>
                            Productos por debajo del nivel mínimo.
                        </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] pr-4">
                        <div className="space-y-4 py-4">
                            {activeAlerts.map(product => {
                                const totalStock = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                                const firstUnit = product.locations[0]?.unit || 'unidades';
                                return (
                                    <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg bg-destructive/5 border-destructive/20">
                                        <div className="space-y-1">
                                            <p className="font-bold text-sm truncate max-w-[150px] sm:max-w-none">{product.name}</p>
                                            <p className="text-[10px] text-muted-foreground font-mono">SKU: {product.sku}</p>
                                        </div>
                                        <div className="text-right">
                                            <Badge variant="destructive" className="mb-1 text-[10px]">
                                                {totalStock} {firstUnit}
                                            </Badge>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>
        </div>
    );
}
