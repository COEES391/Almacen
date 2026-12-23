'use client';

import { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader2, Box, Package, AlertTriangle, FileSpreadsheet, FileText, MoreHorizontal } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ProductForm } from '@/components/products/product-form';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export default function DashboardPage() {
    const db = useFirestore();
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsData, isLoading } = useCollection<Product>(productsQuery);
    const products = productsData || [];

    const lowStockCount = products.filter(p => {
        const total = p.locations.reduce((s, l) => s + l.quantity, 0);
        return total <= (p.minStockThreshold || 10);
    }).length;

    const handleEdit = (product: Product) => {
        setSelectedProduct(product);
        setIsDialogOpen(true);
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header Section con ilustración a la izquierda */}
            <Card className="border-none shadow-sm overflow-hidden bg-[#f3f4f6]">
                <CardContent className="p-0 flex items-center">
                    <div className="p-8 flex items-center gap-4 sm:gap-8 w-full">
                         {/* Ilustración técnica en el lado IZQUIERDO */}
                         <div className="flex items-end gap-2 shrink-0">
                            <div className="w-14 h-14 sm:w-20 sm:h-20 bg-white shadow-sm border-2 border-dashed border-primary/20 rounded-full flex items-center justify-center">
                                <Package className="h-7 w-7 sm:h-10 sm:w-10 text-primary/60" />
                            </div>
                            <div className="w-10 h-16 sm:w-14 sm:h-28 bg-white shadow-sm border-2 border-dashed border-primary/20 rounded-t-xl flex items-center justify-center">
                                <Box className="h-5 w-5 sm:h-7 sm:w-7 text-primary/60" />
                            </div>
                         </div>
                        
                        <div className="space-y-2">
                            <div className="flex items-center gap-3">
                                <div className="w-1 h-8 bg-primary rounded-full" />
                                <h1 className="text-3xl sm:text-4xl font-black text-[#1a1f36] tracking-tight">Inventario actual</h1>
                            </div>
                            <p className="text-[#4b5563] font-medium text-lg">Lista sincronizada en tiempo real.</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Section */}
            <Card className="border-none shadow-sm">
                <CardContent className="p-0 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x">
                    <div className="p-8 flex items-center gap-6">
                        <div className="bg-muted p-4 rounded-xl">
                            <Package className="h-8 w-8 text-[#1a1f36]" />
                        </div>
                        <div>
                            <div className="text-4xl font-black text-[#1a1f36]">{products.length}</div>
                            <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Productos totales</div>
                        </div>
                    </div>
                    <div className="p-8 flex items-center gap-6">
                        <div className="bg-muted p-4 rounded-xl">
                            <Box className="h-8 w-8 text-[#1a1f36]" />
                        </div>
                        <div>
                            <div className="text-4xl font-black text-[#1a1f36]">{lowStockCount}</div>
                            <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Artículos con poco stock</div>
                        </div>
                    </div>
                    <div className="p-8 flex items-center gap-6">
                        <div className="bg-muted p-4 rounded-xl">
                            <AlertTriangle className="h-8 w-8 text-primary" />
                        </div>
                        <div>
                            <div className="text-4xl font-black text-primary">32</div>
                            <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Alertas activas</div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Main Table Card con SCROLLBAR A LA IZQUIERDA */}
            <Card className="border-none shadow-sm overflow-hidden bg-white">
                <div className="p-6 border-b flex items-center justify-between bg-white">
                    <div className="flex items-center gap-3">
                        <div className="w-1 h-6 bg-primary rounded-full" />
                        <h2 className="text-2xl font-black text-[#1a1f36]">Existencias</h2>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button variant="outline" className="border-green-600/30 text-green-700 hover:bg-green-50 font-bold gap-2 h-9">
                            <FileSpreadsheet className="h-4 w-4" />
                            Exportar Excel
                        </Button>
                        <Button variant="outline" className="border-primary/30 text-primary hover:bg-red-50 font-bold gap-2 h-9">
                            <FileText className="h-4 w-4" />
                            Exportar PDF
                        </Button>
                    </div>
                </div>
                <CardContent className="p-0">
                    {/* Contenedor con scrollbar en el lado IZQUIERDO mediante direction: rtl */}
                    <div 
                        className="overflow-y-auto max-h-[600px] border-l-4 border-muted/5" 
                        style={{ direction: 'rtl' }}
                    >
                        {/* Restauramos la dirección ltr para el contenido interno de la tabla */}
                        <div style={{ direction: 'ltr' }} className="p-4">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader className="bg-[#f9fafb] sticky top-0 z-10 shadow-sm">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="font-bold text-[#4b5563] uppercase text-xs">Imagen</TableHead>
                                            <TableHead className="font-bold text-[#4b5563] uppercase text-xs">Producto</TableHead>
                                            <TableHead className="font-bold text-[#4b5563] uppercase text-xs">SKU</TableHead>
                                            <TableHead className="font-bold text-[#4b5563] uppercase text-xs">Proveedor</TableHead>
                                            <TableHead className="font-bold text-[#4b5563] uppercase text-xs">Almacén</TableHead>
                                            <TableHead className="text-right font-bold text-[#4b5563] uppercase text-xs">Cantidad</TableHead>
                                            <TableHead className="font-bold text-[#4b5563] uppercase text-xs">Estado</TableHead>
                                            <TableHead className="text-right font-bold text-[#4b5563] uppercase text-xs">Acciones</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {products.map((product) => {
                                            const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                            const isLow = total <= (product.minStockThreshold || 10);
                                            return (
                                                <TableRow key={product.id} className="hover:bg-[#f9fafb] border-b transition-colors">
                                                    <TableCell>
                                                        <div className="w-16 h-12 bg-white rounded border flex items-center justify-center p-1 overflow-hidden shadow-sm">
                                                            {product.imageUrl ? (
                                                                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                                            ) : (
                                                                <Package className="h-6 w-6 text-muted-foreground/30" />
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-black text-[#1a1f36]">{product.name}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="secondary" className="bg-[#f3f4f6] text-[#4b5563] border-none font-bold">
                                                            {product.sku}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="font-medium text-[#4b5563]">{product.supplier}</TableCell>
                                                    <TableCell className="font-medium text-[#4b5563] uppercase text-[10px] leading-tight max-w-[120px]">
                                                        {product.locations[0]?.warehouse || 'Almacén 1'}
                                                    </TableCell>
                                                    <TableCell className="text-right font-black text-[#1a1f36]">
                                                        {total} piezas
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge className={cn(
                                                            "px-3 py-1 rounded-full font-bold text-[11px] gap-2 border-none",
                                                            isLow ? "bg-red-100 text-red-700" : "bg-[#e7f5ed] text-[#2d9d5c]"
                                                        )}>
                                                            <div className={cn("h-2 w-2 rounded-full", isLow ? "bg-red-600" : "bg-[#2d9d5c]")} />
                                                            {isLow ? 'Stock bajo' : 'En stock'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-[#1a1f36]">
                                                                    <MoreHorizontal className="h-5 w-5" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuItem onClick={() => handleEdit(product)}>
                                                                    Editar Ficha
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </div>
                    {/* Indicador de sincronización */}
                    <div className="p-4 bg-muted/20 flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-[10px] font-black uppercase text-muted-foreground">Sincronizado en tiempo real</span>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) {
                    document.body.style.pointerEvents = 'auto';
                }
            }}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>Editar Producto</DialogTitle>
                        <DialogDescription>Actualice la información del inventario en tiempo real.</DialogDescription>
                    </DialogHeader>
                    {selectedProduct && (
                        <ProductForm 
                            product={selectedProduct} 
                            onSuccess={() => setIsDialogOpen(false)} 
                        />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}