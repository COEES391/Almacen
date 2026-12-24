'use client';

import { useState, useMemo, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProductsTable } from "@/components/products/products-table";
import { ProductForm } from "@/components/products/product-form";
import { Input } from "@/components/ui/input";
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Product } from "@/lib/definitions";
import { PlusCircle, Search, FileSpreadsheet, FileText, Loader2, X, Warehouse, ClipboardList } from "lucide-react";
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
        <div className="flex flex-col gap-4 w-full pb-10">
            <div className="flex flex-col sm:flex-row items-baseline sm:items-center justify-between gap-2">
                <h1 className="section-title text-xl text-[#6a1b31]">Gestión de Productos</h1>
                {role === 'Admin' && (
                    <Button onClick={handleAddProduct} className="bg-primary hover:bg-primary/90 h-8 px-4 rounded-full font-bold text-[10px] uppercase shadow-sm">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Nuevo Insumo
                    </Button>
                )}
            </div>

            <Card className="border-none shadow-md rounded-2xl bg-white overflow-hidden">
                <CardHeader className="py-2 px-4 border-b bg-primary/5">
                    <CardTitle className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <ClipboardList className="h-3 w-3" /> Catálogo de Existencias Autorizado
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/50 px-2 py-0.5 rounded-full border border-primary/5">
                            <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[8px] font-black text-primary uppercase tracking-wider">Sincronizado</span>
                        </div>
                    </CardTitle>
                </CardHeader>
                
                <div className="p-3 border-b flex flex-col xl:flex-row items-center justify-between gap-4 bg-white">
                    <div className="flex flex-col md:flex-row items-center gap-3 w-full flex-1">
                        <div className="relative flex-1 w-full">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar por producto o SKU..." 
                                className="pl-11 h-9 bg-[#f8fafc] border-primary/10 focus:border-primary rounded-full text-[11px] font-medium"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {searchTerm && (
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 hover:bg-transparent"
                                    onClick={() => setSearchTerm('')}
                                >
                                    <X className="h-3 w-3 text-muted-foreground" />
                                </Button>
                            )}
                        </div>

                        <div className="w-full md:w-[200px] shrink-0">
                            <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                                <SelectTrigger className="h-9 bg-[#f8fafc] border-primary/10 rounded-full text-[11px] px-6 font-bold text-primary">
                                    <div className="flex items-center gap-2">
                                        <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                                        <SelectValue placeholder="Bodega" />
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

                    <div className="flex items-center gap-2 w-full xl:w-auto justify-center sm:justify-end">
                        <Button 
                            variant="outline" 
                            onClick={exportToExcel}
                            className="border-green-600/30 text-green-700 hover:bg-green-50 font-black gap-2 h-9 px-4 rounded-xl text-[9px] uppercase tracking-wider"
                        >
                            <FileSpreadsheet className="h-4 w-4" />
                            Excel
                        </Button>
                        <Button 
                            variant="outline" 
                            onClick={exportToPDF}
                            className="border-primary/30 text-primary hover:bg-[#fde7ec] font-black gap-2 h-9 px-4 rounded-xl text-[9px] uppercase tracking-wider"
                        >
                            <FileText className="h-4 w-4" />
                            PDF
                        </Button>
                    </div>
                </div>

                <CardContent className="p-0">
                    <ScrollArea type="always" className="h-[480px] w-full bg-white pr-4">
                        <ProductsTable products={filteredProducts} onEdit={handleEditProduct} role={role} />
                        <ScrollBar orientation="vertical" />
                    </ScrollArea>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
                <DialogContent className="w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-hidden p-0">
                    <DialogHeader className="p-4 border-b">
                        <DialogTitle className="text-[#6a1b31] uppercase font-black">Alta de Nuevo Producto</DialogTitle>
                        <DialogDescription className="text-xs">
                           Sincronización instantánea con el inventario global de LUBATOL PRO.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="p-4">
                        {isDialogOpen && (
                          <ProductForm 
                              key={selectedProduct?.id || 'new-form'}
                              product={selectedProduct} 
                              onSuccess={() => handleOpenChange(false)} 
                          />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
