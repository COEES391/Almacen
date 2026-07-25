'use client';

import { useState, useCallback } from 'react';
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

    const handleEditProduct = useCallback((product: Product) => {
        if (role === 'Empleado') return;
        setSelectedProduct(product);
        setIsEditDialogOpen(true);
    }, [role]);

    const handleEditDialogChange = (open: boolean) => {
        setIsEditDialogOpen(open);
        if (!open) {
            // Limpiamos el producto seleccionado al cerrar para permitir ediciones sucesivas
            setSelectedProduct(null);
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const products = productsData || [];
    
    // Artículos con poco stock (umbral de advertencia general)
    const lowStockProducts = products.filter(p => {
        const totalStock = p.locations.reduce((sum, l) => sum + l.quantity, 0);
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 20;
        const criticalThreshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold && totalStock > criticalThreshold;
    });

    // Alertas Activas (umbral crítico configurado)
    const activeAlerts = products.filter(p => {
        const totalStock = p.locations.reduce((sum, l) => sum + l.quantity, 0);
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold;
    });
    
    return (
        <div className="flex flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <StatsCard 
                    title="Productos totales" 
                    value={products.length.toString()} 
                    icon={Package} 
                />
                <StatsCard 
                    title="Artículos con poco stock" 
                    value={lowStockProducts.length.toString()} 
                    icon={PackageMinus} 
                    description="Basado en umbrales de advertencia" 
                    onClick={() => lowStockProducts.length > 0 && setIsLowStockDialogOpen(true)}
                />
                <StatsCard 
                    title="Alertas Activas" 
                    value={activeAlerts.length.toString()} 
                    icon={AlertTriangle} 
                    description="Requieren atención inmediata"
                    urgent={activeAlerts.length > 0}
                    onClick={() => activeAlerts.length > 0 && setIsAlertsDialogOpen(true)}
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

             {/* Dialog para Editar Producto */}
             <Dialog open={isEditDialogOpen} onOpenChange={handleEditDialogChange}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Editar Producto</DialogTitle>
                        <DialogDescription>
                           Modifique los detalles de su producto. Los cambios se guardarán en la nube.
                        </DialogDescription>
                    </DialogHeader>
                    {isEditDialogOpen && (
                      <ProductForm 
                          key={selectedProduct?.id || 'dash-edit-form'}
                          product={selectedProduct} 
                          onSuccess={() => handleEditDialogChange(false)} 
                      />
                    )}
                </DialogContent>
            </Dialog>

            {/* Dialog para ver Artículos con Poco Stock (Advertencia) */}
            <Dialog open={isLowStockDialogOpen} onOpenChange={setIsLowStockDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-amber-600">
                            <Info className="h-5 w-5" />
                            Artículos con Poco Stock
                        </DialogTitle>
                        <DialogDescription>
                            Productos que están próximos a alcanzar niveles críticos.
                        </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] pr-4">
                        <div className="space-y-4 py-4">
                            {lowStockProducts.map(product => {
                                const totalStock = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                                return (
                                    <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg bg-amber-500/5 border-amber-500/20">
                                        <div className="space-y-1">
                                            <p className="font-bold text-sm">{product.name}</p>
                                            <p className="text-xs text-muted-foreground font-mono">SKU: {product.sku}</p>
                                        </div>
                                        <div className="text-right">
                                            <Badge variant="secondary" className="mb-1 bg-amber-500 text-white hover:bg-amber-600">
                                                {totalStock} unidades
                                            </Badge>
                                            <p className="text-[10px] text-muted-foreground uppercase font-bold">
                                                Advertencia: {product.minStockThreshold ? product.minStockThreshold : 20}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>

            {/* Dialog para ver Alertas Activas (Crítico) */}
            <Dialog open={isAlertsDialogOpen} onOpenChange={setIsAlertsDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <AlertCircle className="h-5 w-5" />
                            Alertas de Stock Crítico
                        </DialogTitle>
                        <DialogDescription>
                            Los siguientes productos están por debajo del nivel mínimo configurado.
                        </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] pr-4">
                        <div className="space-y-4 py-4">
                            {activeAlerts.map(product => {
                                const totalStock = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                                return (
                                    <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg bg-destructive/5 border-destructive/20">
                                        <div className="space-y-1">
                                            <p className="font-bold text-sm">{product.name}</p>
                                            <p className="text-xs text-muted-foreground font-mono">SKU: {product.sku}</p>
                                        </div>
                                        <div className="text-right">
                                            <Badge variant="destructive" className="mb-1">
                                                {totalStock} unidades
                                            </Badge>
                                            <p className="text-[10px] text-muted-foreground uppercase font-bold">
                                                Mínimo: {product.minStockThreshold ?? 10}
                                            </p>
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