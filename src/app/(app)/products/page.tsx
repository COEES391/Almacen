
'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProductsTable } from "@/components/products/products-table";
import { ProductForm } from "@/components/products/product-form";
import { Input } from "@/components/ui/input";
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Product } from "@/lib/definitions";
import { PlusCircle, Search, FileSpreadsheet, FileText, Loader2, X, Warehouse } from "lucide-react";
import { useRole } from "@/lib/role-context";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useToast } from '@/hooks/use-toast';

export default function ProductsPage() {
    const { role } = useRole();
    const db = useFirestore();
    const { toast } = useToast();

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsList, isLoading } = useCollection<Product>(productsQuery);

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');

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
        }
    };

    const uniqueWarehouses = useMemo(() => {
        const warehouses = new Set<string>();
        productsList?.forEach(p => {
            p.locations?.forEach(loc => {
                if (loc.warehouse) warehouses.add(loc.warehouse);
            });
        });
        return Array.from(warehouses).sort();
    }, [productsList]);

    const filteredProducts = useMemo(() => {
        let products = productsList || [];

        // Filtro por Bodega
        if (selectedWarehouse !== 'all') {
            products = products.filter(p => 
                p.locations?.some(loc => loc.warehouse === selectedWarehouse)
            );
        }

        // Filtro por Búsqueda
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            products = products.filter(p => 
                p.name.toLowerCase().includes(term) || 
                p.sku.toLowerCase().includes(term) || 
                p.supplier.toLowerCase().includes(term)
            );
        }
        return products;
    }, [searchTerm, selectedWarehouse, productsList]);

    const exportToExcel = () => {
        const dataToExport = filteredProducts.map(p => ({
            Producto: p.name,
            SKU: p.sku,
            Proveedor: p.supplier,
            Bodega: p.locations.map(l => l.warehouse).join(', '),
            Existencia: p.locations.reduce((s, l) => s + l.quantity, 0),
            Unidad: p.locations[0]?.unit || 'unidades'
        }));
        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
        XLSX.writeFile(workbook, "Catálogo_LUBATOL_PRO.xlsx");
        toast({ title: "Excel generado", description: "Descarga exitosa." });
    };

    const exportToPDF = () => {
        const doc = new jsPDF();
        const tableData = filteredProducts.map(p => [
            p.name, p.sku,
            p.locations.map(l => l.warehouse).join(', '),
            p.locations.reduce((s, l) => s + l.quantity, 0).toString(),
            p.locations[0]?.unit || 'unidades'
        ]);
        doc.text("LUBATOL PRO - Catálogo de Existencias", 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Producto', 'SKU', 'Bodegas', 'Efectivo', 'Unidad']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [106, 27, 49] },
        });
        doc.save("Catálogo_LUBATOL_PRO.pdf");
        toast({ title: "PDF generado", description: "Descarga exitosa." });
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 max-w-[1200px] mx-auto pb-10">
            <div className="flex flex-col sm:flex-row items-baseline sm:items-center justify-between gap-2">
                <h1 className="section-title text-xl">Gestión de Productos</h1>
                {role === 'Admin' && (
                    <Button onClick={handleAddProduct} className="bg-primary hover:bg-primary/90 h-8 px-4 rounded-full font-bold text-[10px] uppercase shadow-sm">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Nuevo Insumo
                    </Button>
                )}
            </div>

            {/* Barra de Búsqueda, Filtro de Bodega y Acciones */}
            <div className="bg-white/70 backdrop-blur-md border border-[#f1f5f9] rounded-xl shadow-sm p-4 flex flex-col lg:flex-row items-center justify-between gap-4">
                <div className="flex flex-col md:flex-row items-center gap-4 w-full max-w-[800px]">
                    <div className="relative w-full">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Buscar por producto o SKU" 
                            className="pl-11 h-11 bg-[#f8fafc] border-primary/10 focus:border-primary rounded-full text-[13px]"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 hover:bg-transparent"
                                onClick={() => setSearchTerm('')}
                            >
                                <X className="h-4 w-4 text-muted-foreground" />
                            </Button>
                        )}
                    </div>

                    <div className="w-full md:w-[280px] shrink-0">
                        <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                            <SelectTrigger className="h-11 bg-[#f8fafc] border-primary/10 rounded-full text-[13px] px-6">
                                <div className="flex items-center gap-2">
                                    <Warehouse className="h-4 w-4 text-muted-foreground" />
                                    <SelectValue placeholder="Todas las Bodegas" />
                                </div>
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="all" className="font-bold">Todas las Bodegas</SelectItem>
                                {uniqueWarehouses.map(w => (
                                    <SelectItem key={w} value={w}>{w}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="flex items-center gap-3 w-full lg:w-auto">
                    <Button 
                        variant="outline" 
                        onClick={exportToExcel}
                        className="flex-1 md:flex-none border-green-600/30 text-green-700 hover:bg-green-50 font-black gap-2 h-10 px-5 rounded-lg text-[10px] uppercase tracking-wider"
                    >
                        <FileSpreadsheet className="h-4 w-4" />
                        Excel
                    </Button>
                    <Button 
                        variant="outline" 
                        onClick={exportToPDF}
                        className="flex-1 md:flex-none border-primary/30 text-primary hover:bg-[#fde7ec] font-black gap-2 h-10 px-5 rounded-lg text-[10px] uppercase tracking-wider"
                    >
                        <FileText className="h-4 w-4" />
                        PDF
                    </Button>
                </div>
            </div>

            {/* Listado de Resultados */}
            <Card className="border-none shadow-sm rounded-xl overflow-hidden bg-white/50">
                <CardContent className="p-0">
                    <ScrollArea type="always" className="h-[750px] w-full">
                        <ProductsTable products={filteredProducts} onEdit={handleEditProduct} role={role} />
                        <ScrollBar orientation="vertical" className="bg-muted/10 w-3" />
                    </ScrollArea>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
                <DialogContent className="w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{selectedProduct ? 'Editar Ficha Técnica' : 'Alta de Nuevo Producto'}</DialogTitle>
                        <DialogDescription>
                           Sincronización instantánea con el inventario global de LUBATOL PRO.
                        </DialogDescription>
                    </DialogHeader>
                    {isDialogOpen && (
                      <ProductForm 
                          key={selectedProduct?.id || 'new-form'}
                          product={selectedProduct} 
                          onSuccess={() => handleOpenChange(false)} 
                      />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

