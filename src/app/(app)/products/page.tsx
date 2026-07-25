
'use client';
import { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProductsTable } from "@/components/products/products-table";
import { ProductForm } from "@/components/products/product-form";
import { Input } from "@/components/ui/input";
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Product } from "@/lib/definitions";
import { PlusCircle, Barcode, X, Loader2 } from "lucide-react";
import { useRole } from "@/lib/role-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";


export default function ProductsPage() {
    const { role } = useRole();
    const db = useFirestore();

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsList, isLoading } = useCollection<Product>(productsQuery);

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const handleAddProduct = () => {
        setSelectedProduct(null);
        setIsDialogOpen(true);
    };

    const handleEditProduct = (product: Product) => {
        if (role === 'Empleado') return;
        // Añadimos un pequeño retraso para permitir que el DropdownMenu se cierre
        // completamente antes de abrir el diálogo, evitando conflictos de foco.
        setTimeout(() => {
            setSelectedProduct(product);
            setIsDialogOpen(true);
        }, 100);
    };

    const handleCloseDialog = () => {
        setIsDialogOpen(false);
        setSelectedProduct(null);
    }

    const filteredProducts = useMemo(() => {
        const products = productsList || [];
        if (!searchTerm) return products;
        const term = searchTerm.toLowerCase();
        return products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.sku.toLowerCase().includes(term) || 
            p.supplier.toLowerCase().includes(term)
        );
    }, [searchTerm, productsList]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Gestión de Productos</h1>
                    <p className="text-muted-foreground">Administre su catálogo completo sincronizado con la nube.</p>
                </div>
                {role === 'Admin' && (
                    <Button onClick={handleAddProduct} className="bg-primary hover:bg-primary/90">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Agregar nuevo producto
                    </Button>
                )}
            </div>

            <Card className="border-none shadow-md">
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Filtros y Búsqueda</CardTitle>
                    <CardDescription>Busque productos por nombre, SKU o proveedor.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-3 items-center">
                        <div className="relative w-full sm:max-w-sm">
                            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                                <Barcode className="h-4 w-4 text-primary" />
                            </div>
                            <Input
                                placeholder="Escanear SKU o buscar..."
                                className="pl-10 h-11 border-primary/20 focus-visible:ring-primary"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {searchTerm && (
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground"
                                    onClick={() => setSearchTerm('')}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="p-0">
                    <ProductsTable products={filteredProducts} onEdit={handleEditProduct} role={role} />
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={(open) => {
                if (!open) handleCloseDialog();
            }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{selectedProduct ? 'Editar Producto' : 'Agregar Nuevo Producto'}</DialogTitle>
                        <DialogDescription>
                           Los cambios realizados aquí se sincronizarán inmediatamente con la base de datos central.
                        </DialogDescription>
                    </DialogHeader>
                    {isDialogOpen && (
                      <ProductForm 
                          key={selectedProduct?.id || 'new-product-form'}
                          product={selectedProduct} 
                          onSuccess={handleCloseDialog} 
                      />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
