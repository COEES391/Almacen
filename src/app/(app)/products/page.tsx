'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    const [warehouseFilter, setWarehouseFilter] = useState('all');

    // Force pointer-events restoration when dialog closes
    useEffect(() => {
        if (!isDialogOpen) {
            document.body.style.pointerEvents = 'auto';
            const timer = setTimeout(() => {
                document.body.style.pointerEvents = 'auto';
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [isDialogOpen]);

    const handleAddProduct = () => {
        setSelectedProduct(null);
        setIsDialogOpen(true);
    };

    const handleEditProduct = useCallback((product: Product) => {
        setSelectedProduct(product);
        setIsDialogOpen(true);
    }, []);

    const handleOpenChange = (open: boolean) => {
        setIsDialogOpen(open);
        if (!open) {
            setSelectedProduct(null);
            document.body.style.pointerEvents = 'auto';
        }
    };

    const warehouses = useMemo(() => {
        if (!productsList) return [];
        const allWarehouses = productsList.flatMap(p => p.locations?.map(l => l.warehouse) || []);
        return Array.from(new Set(allWarehouses)).sort();
    }, [productsList]);

    const filteredProducts = useMemo(() => {
        let products = productsList || [];
        
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            products = products.filter(p => 
                p.name.toLowerCase().includes(term) || 
                p.sku.toLowerCase().includes(term) || 
                p.supplier.toLowerCase().includes(term)
            );
        }

        if (warehouseFilter !== 'all') {
            products = products.map(p => {
                const filteredLocations = p.locations.filter(l => l.warehouse === warehouseFilter);
                if (filteredLocations.length > 0) {
                    return { ...p, locations: filteredLocations };
                }
                return null;
            }).filter(p => p !== null) as Product[];
        }

        return products;
    }, [searchTerm, warehouseFilter, productsList]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-headline tracking-tight text-primary uppercase">Gestión de Productos</h1>
                    <p className="text-muted-foreground">Administre su catálogo completo sincronizado en tiempo real.</p>
                </div>
                {role === 'Admin' && (
                    <Button onClick={handleAddProduct} className="bg-primary hover:bg-primary/90 shadow-sm">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Nuevo Producto
                    </Button>
                )}
            </div>

            <Card className="border-none shadow-md overflow-hidden">
                <CardHeader className="pb-3 bg-muted/20">
                    <CardTitle className="text-lg">Filtros Inteligentes</CardTitle>
                    <CardDescription>Busque productos por nombre, SKU o filtre por almacén específico.</CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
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
                                    className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground hover:text-foreground"
                                    onClick={() => setSearchTerm('')}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                        <div className="w-full md:w-[240px]">
                            <Select value={warehouseFilter} onValueChange={setWarehouseFilter}>
                                <SelectTrigger className="h-11 border-primary/20">
                                    <SelectValue placeholder="Almacén de filtrado" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas las Bodegas</SelectItem>
                                    {warehouses.map(w => (
                                        <SelectItem key={w} value={w}>{w}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card className="shadow-lg border-none">
                <CardContent className="p-0">
                    <ProductsTable products={filteredProducts} onEdit={handleEditProduct} role={role} />
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>{selectedProduct ? 'Editar Producto' : 'Crear Producto'}</DialogTitle>
                        <DialogDescription>
                           Complete la información técnica. Los cambios se reflejarán instantáneamente en todo el sistema.
                        </DialogDescription>
                    </DialogHeader>
                    {isDialogOpen && (
                      <ProductForm 
                          key={selectedProduct?.id || 'new-product-form'}
                          product={selectedProduct} 
                          onSuccess={() => handleOpenChange(false)} 
                      />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
