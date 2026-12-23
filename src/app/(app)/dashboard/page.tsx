
'use client';

import { useState, useEffect } from 'react';
import { StockTable } from '@/components/dashboard/stock-table';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { ArrowDownToLine, ArrowUpFromLine, AlertTriangle, Loader2 } from 'lucide-react';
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
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
    const { role } = useRole();
    const db = useFirestore();

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsData, isLoading } = useCollection<Product>(productsQuery);

    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

    useEffect(() => {
        if (!isEditDialogOpen) {
            document.body.style.pointerEvents = 'auto';
        }
    }, [isEditDialogOpen]);

    const handleEditProduct = (product: Product) => {
        setSelectedProduct(product);
        setIsEditDialogOpen(true);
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
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold;
    });

    return (
        <div className="flex flex-col gap-10">
            {/* Page Title with side bar */}
            <div className="flex items-center gap-4">
                <div className="w-1.5 h-10 bg-primary rounded-full" />
                <h1 className="text-4xl font-black tracking-tight text-[#1a1f36]">Tablero de almacén</h1>
            </div>

            {/* Quick Actions Buttons Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Link href="/stock-in" className="w-full">
                    <Button variant="outline" className="w-full h-24 text-xl font-bold gap-4 border-2 border-primary/20 bg-primary/5 hover:bg-primary/10 transition-all rounded-xl shadow-sm">
                        <ArrowDownToLine className="h-8 w-8 text-primary" />
                        Entrada de stock
                    </Button>
                </Link>
                <Link href="/stock-out" className="w-full">
                    <Button variant="outline" className="w-full h-24 text-xl font-bold gap-4 border-2 border-muted hover:border-primary/30 transition-all rounded-xl shadow-sm">
                        <ArrowUpFromLine className="h-8 w-8 text-[#1a1f36]" />
                        Salida de stock
                    </Button>
                </Link>
                <Link href="/alerts" className="w-full">
                    <Button variant="outline" className="w-full h-24 text-xl font-bold gap-4 border-2 border-accent/20 bg-accent/5 hover:bg-accent/10 transition-all text-accent rounded-xl justify-between px-6 shadow-sm">
                        <div className="flex items-center gap-4">
                            <AlertTriangle className="h-8 w-8" />
                            <span>{lowStockProducts.length} alertas activas</span>
                        </div>
                        <span className="text-2xl">›</span>
                    </Button>
                </Link>
            </div>

            {/* Stock List Section */}
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <h2 className="text-3xl font-black text-[#1a1f36]">Inventario actual</h2>
                        <div className="h-6 w-px bg-muted" />
                        <span className="text-muted-foreground font-medium">{products.length} productos • {lowStockProducts.length} con poco stock</span>
                    </div>
                </div>

                <StockTable products={products} onEdit={handleEditProduct} role={role} />
            </div>

            <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-green-500" />
                <span className="text-sm font-medium text-muted-foreground">Sincronizado</span>
            </div>

             <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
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
                          onSuccess={() => setIsEditDialogOpen(false)} 
                      />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
