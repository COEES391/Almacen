
'use client';
import { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProductsTable } from "@/components/products/products-table";
import { ProductForm } from "@/components/products/product-form";
import { Input } from "@/components/ui/input";
import { products } from "@/lib/data";
import type { Product } from "@/lib/definitions";
import { PlusCircle, Barcode, Search, X } from "lucide-react";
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
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const handleAddProduct = () => {
        setSelectedProduct(null);
        setIsDialogOpen(true);
    };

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

    const filteredProducts = useMemo(() => {
        if (!searchTerm) return products;
        const term = searchTerm.toLowerCase();
        return products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.sku.toLowerCase().includes(term) ||
            p.supplier.toLowerCase().includes(term)
        );
    }, [searchTerm]);

    if (role === 'Empleado') {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center gap-4">
                <div className="p-4 bg-muted rounded-full">
                    <Barcode className="h-12 w-12 text-muted-foreground opacity-50" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold tracking-tight">Acceso Restringido</h2>
                    <p className="text-muted-foreground max-w-xs">No tienes permisos para gestionar el catálogo de productos. Contacta al administrador.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Gestión de Productos</h1>
                    <p className="text-muted-foreground">Administre su catálogo completo y controle los niveles de inventario.</p>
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
                    <CardDescription>Use su escáner o escriba para encontrar productos rápidamente.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-3 items-center">
                        <div className="relative w-full sm:max-w-sm">
                            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                                <Barcode className="h-4 w-4 text-primary animate-pulse" />
                            </div>
                            <Input
                                placeholder="Escanear SKU o buscar..."
                                className="pl-10 h-11 border-primary/20 focus-visible:ring-primary"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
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
                        <div className="text-sm text-muted-foreground hidden sm:block">
                            Mostrando {filteredProducts.length} de {products.length} productos
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="p-0">
                    <ProductsTable products={filteredProducts} onEdit={handleEditProduct} role={role} />
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{selectedProduct ? 'Editar Producto' : 'Agregar Nuevo Producto'}</DialogTitle>
                        <DialogDescription>
                           {selectedProduct ? 'Modifique los detalles de su producto.' : 'Complete el formulario para agregar un nuevo producto a su inventario.'}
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
