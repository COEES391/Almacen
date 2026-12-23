
'use client';

import { useState, useMemo, useEffect } from "react";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, doc } from "firebase/firestore";
import type { Product } from "@/lib/definitions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Warehouse, Box, ClipboardList, FileDown, Table as TableIcon, History, RefreshCw, ArrowRight, Barcode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { updateDocumentNonBlocking, addDocumentNonBlocking } from "@/firebase";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StockLogDialog } from "@/components/stock/stock-log-dialog";
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function WarehousesPage() {
    const db = useFirestore();
    const { toast } = useToast();

    const [selectedProductId, setSelectedProductId] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [sourceWarehouse, setSourceWarehouse] = useState("");
    const [targetWarehouse, setTargetWarehouse] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [unit, setUnit] = useState<'Pieza' | 'Caja' | 'Garrafa' | 'Cubeta' | 'Tambo'>('Pieza');
    const [isTransferring, setIsTransferring] = useState(false);
    
    const [viewingWarehouse, setViewingWarehouse] = useState<string | null>(null);
    const [isBitacoraOpen, setIsBitacoraOpen] = useState(false);

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: products, isLoading } = useCollection<Product>(productsQuery);

    const filteredProductsForSelect = useMemo(() => {
        if (!products) return [];
        if (!searchTerm) return products;
        const term = searchTerm.toLowerCase();
        return products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.sku.toLowerCase().includes(term)
        );
    }, [products, searchTerm]);

    const selectedProduct = useMemo(() => {
        return products?.find(p => p.id === selectedProductId) || null;
    }, [selectedProductId, products]);

    // Auto-select if SKU matches exactly
    useEffect(() => {
        if (searchTerm.length >= 3) {
            const exactMatch = products?.find(p => p.sku.toLowerCase() === searchTerm.toLowerCase());
            if (exactMatch && exactMatch.id !== selectedProductId) {
                handleProductChange(exactMatch.id);
            }
        }
    }, [searchTerm, products]);

    const handleProductChange = (id: string) => {
        setSelectedProductId(id);
        const prod = products?.find(p => p.id === id);
        if (prod && prod.locations && prod.locations.length > 0) {
            const bestLoc = [...prod.locations].sort((a, b) => b.quantity - a.quantity)[0];
            setSourceWarehouse(bestLoc.warehouse);
            if (bestLoc.unit) {
                setUnit(bestLoc.unit);
            }
        } else {
            setSourceWarehouse("");
        }
    };

    const availableSourceWarehouses = useMemo(() => {
        return selectedProduct?.locations || [];
    }, [selectedProduct]);

    const allRegisteredWarehouses = useMemo(() => {
        const warehouses = new Set<string>();
        products?.forEach(p => {
            p.locations?.forEach(loc => {
                if (loc.warehouse) warehouses.add(loc.warehouse);
            });
        });
        if (warehouses.size === 0) warehouses.add('Almacén Principal');
        return Array.from(warehouses).sort();
    }, [products]);

    const warehouseProductsDetail = useMemo(() => {
        if (!viewingWarehouse || !products) return [];
        return products.filter(p => 
            p.locations.some(loc => loc.warehouse === viewingWarehouse && loc.quantity > 0)
        ).map(p => ({
            ...p,
            currentLoc: p.locations.find(loc => loc.warehouse === viewingWarehouse)
        }));
    }, [viewingWarehouse, products]);

    const exportWarehouseExcel = () => {
        if (!viewingWarehouse || warehouseProductsDetail.length === 0) return;
        
        const dataToExport = warehouseProductsDetail.map(p => ({
            Producto: p.name,
            SKU: p.sku,
            Bodega: viewingWarehouse,
            Cantidad: p.currentLoc?.quantity || 0,
            Unidad: p.currentLoc?.unit || 'Pieza',
            'Última Actualización': p.lastUpdated || 'N/A'
        }));

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
        XLSX.writeFile(workbook, `Inventario_${viewingWarehouse.replace(/\s+/g, '_')}.xlsx`);
        
        toast({
            title: "Excel generado",
            description: `Inventario de ${viewingWarehouse} descargado con éxito.`,
        });
    };

    const exportWarehousePDF = () => {
        if (!viewingWarehouse || warehouseProductsDetail.length === 0) return;
        
        const doc = new jsPDF();
        const tableData = warehouseProductsDetail.map(p => [
            p.name,
            p.sku,
            p.currentLoc?.quantity.toString() || '0',
            p.currentLoc?.unit || 'Pieza'
        ]);

        doc.setFontSize(18);
        doc.text(`Inventario Detallado: ${viewingWarehouse}`, 14, 22);
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Generado el: ${new Date().toLocaleString()}`, 14, 30);
        doc.text(`LUBATOL PRO - Control de Almacenes`, 14, 35);

        autoTable(doc, {
            startY: 40,
            head: [['Producto', 'SKU', 'Cantidad', 'Unidad']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [106, 27, 49] }, // Color Guinda en lugar de azul
        });

        doc.save(`Inventario_${viewingWarehouse.replace(/\s+/g, '_')}.pdf`);
        
        toast({
            title: "PDF generado",
            description: `Reporte de ${viewingWarehouse} descargado con éxito.`,
        });
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const warehouseData = products?.reduce((acc, product) => {
        product.locations?.forEach(loc => {
            if (!loc.warehouse) return;
            if (!acc[loc.warehouse]) {
                acc[loc.warehouse] = {
                    name: loc.warehouse,
                    productCount: 0,
                    totalItems: 0,
                    units: new Set<string>()
                };
            }
            acc[loc.warehouse].productCount += 1;
            acc[loc.warehouse].totalItems += loc.quantity;
            if (loc.unit) {
                acc[loc.warehouse].units.add(loc.unit);
            }
        });
        return acc;
    }, {} as Record<string, { name: string, productCount: number, totalItems: number, units: Set<string> }>) || {};

    const warehouses = Object.values(warehouseData).sort((a, b) => a.name.localeCompare(b.name));

    const handleTransfer = () => {
        if (!db || !selectedProduct || !sourceWarehouse || !targetWarehouse) {
            toast({ variant: "destructive", title: "Error", description: "Complete todos los campos de transferencia." });
            return;
        }

        if (sourceWarehouse === targetWarehouse) {
            toast({ variant: "destructive", title: "Movimiento Inválido", description: "El almacén de origen y destino no pueden ser el mismo." });
            return;
        }

        const sourceLoc = selectedProduct.locations.find(l => l.warehouse === sourceWarehouse);
        if (!sourceLoc || sourceLoc.quantity < quantity) {
            toast({
                variant: "destructive",
                title: "Stock Insuficiente",
                description: `Solo hay ${sourceLoc?.quantity || 0} disponibles en ${sourceWarehouse}.`
            });
            return;
        }

        setIsTransferring(true);

        try {
            const productRef = doc(db, 'inventory_items', selectedProduct.id);
            
            let targetFound = false;
            let updatedLocations = selectedProduct.locations.map(loc => {
                if (loc.warehouse === sourceWarehouse) {
                    return { ...loc, quantity: loc.quantity - quantity };
                }
                if (loc.warehouse === targetWarehouse) {
                    targetFound = true;
                    return { ...loc, quantity: loc.quantity + quantity };
                }
                return loc;
            });

            if (!targetFound) {
                updatedLocations.push({ warehouse: targetWarehouse, quantity: quantity, unit: unit });
            }

            updatedLocations = updatedLocations.filter(loc => loc.quantity >= 0);

            updateDocumentNonBlocking(productRef, {
                locations: updatedLocations,
                updatedAt: new Date().toISOString()
            });

            const logsRef = collection(db, 'stock_logs');
            addDocumentNonBlocking(logsRef, {
                productId: selectedProduct.id,
                productName: selectedProduct.name,
                sku: selectedProduct.sku,
                type: 'out',
                quantity: quantity,
                unit: unit,
                date: new Date().toISOString(),
                actor: `Transferencia a ${targetWarehouse}`,
                observations: `Intercambio interno de stock`,
                warehouse: sourceWarehouse
            });

            addDocumentNonBlocking(logsRef, {
                productId: selectedProduct.id,
                productName: selectedProduct.name,
                sku: selectedProduct.sku,
                type: 'in',
                quantity: quantity,
                unit: unit,
                date: new Date().toISOString(),
                actor: `Transferencia desde ${sourceWarehouse}`,
                observations: `Intercambio interno de stock`,
                warehouse: targetWarehouse
            });

            toast({
                title: "Intercambio Exitoso",
                description: `Se transfirieron ${quantity} ${unit}(s) de ${selectedProduct.name} con éxito.`,
            });

            setSelectedProductId("");
            setSearchTerm("");
            setSourceWarehouse("");
            setTargetWarehouse("");
            setQuantity(1);
        } catch (err) {
            toast({ variant: "destructive", title: "Error", description: "No se pudo procesar la transferencia." });
        } finally {
            setIsTransferring(false);
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-headline tracking-tight text-primary uppercase">Control e Intercambio de Bodegas</h1>
                    <p className="text-muted-foreground">Resumen global de existencias y sistema de intercambio de insumos en tiempo real.</p>
                </div>
                <div className="w-full md:w-auto flex justify-end">
                    <Button 
                        variant="outline" 
                        className="gap-2 border-primary/20 hover:bg-primary/5"
                        onClick={() => setIsBitacoraOpen(true)}
                    >
                        <History className="h-4 w-4 text-primary" />
                        Ver Bitácora de Movimientos
                    </Button>
                </div>
            </div>

            <Card className="border-2 border-primary/20 shadow-md">
                <CardHeader className="bg-primary/5">
                    <CardTitle className="text-xl font-headline flex items-center gap-2 text-primary">
                        <RefreshCw className="h-5 w-5" />
                        Sistema de Intercambio / Transferencia de Productos
                    </CardTitle>
                    <CardDescription>
                        Mueva existencias de una bodega a otra basándose en el catálogo autorizado de LUBATOL PRO.
                    </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Seleccionar Insumo (Filtro SKU)</label>
                            <div className="space-y-1">
                                <div className="relative">
                                    <Input 
                                        placeholder="Buscar SKU o nombre..." 
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="border-primary/20 h-8 text-[10px] pr-8"
                                    />
                                    <Barcode className="absolute right-2 top-2 h-4 w-4 text-muted-foreground" />
                                </div>
                                <Select value={selectedProductId} onValueChange={handleProductChange}>
                                    <SelectTrigger className="border-primary/20 h-11">
                                        <SelectValue placeholder={selectedProduct ? selectedProduct.name : "Elija un producto..."} />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[300px] overflow-y-auto">
                                        {filteredProductsForSelect.map(p => (
                                            <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                                        ))}
                                        {filteredProductsForSelect.length === 0 && (
                                            <div className="p-4 text-center text-xs text-muted-foreground">
                                                No se encontraron coincidencias
                                            </div>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Bodega de Origen</label>
                            <Select value={sourceWarehouse} onValueChange={(val) => {
                                setSourceWarehouse(val);
                                const currentLoc = selectedProduct?.locations.find(l => l.warehouse === val);
                                if (currentLoc && currentLoc.unit) setUnit(currentLoc.unit);
                            }}>
                                <SelectTrigger className="border-primary/20 h-11">
                                    <SelectValue placeholder="Origen..." />
                                </SelectTrigger>
                                <SelectContent className="max-h-[300px] overflow-y-auto">
                                    {availableSourceWarehouses.map(loc => (
                                        <SelectItem key={loc.warehouse} value={loc.warehouse}>
                                            {loc.warehouse} ({loc.quantity} {loc.unit || 'Pieza'})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Bodega de Destino</label>
                            <Select value={targetWarehouse} onValueChange={setTargetWarehouse}>
                                <SelectTrigger className="border-primary/20 h-11">
                                    <SelectValue placeholder="Destino..." />
                                </SelectTrigger>
                                <SelectContent className="max-h-[300px] overflow-y-auto">
                                    {allRegisteredWarehouses.map(w => (
                                        <SelectItem key={w} value={w}>{w}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Cantidad ({unit})</label>
                            <Input
                                type="number"
                                min={1}
                                value={quantity}
                                onChange={(e) => setQuantity(Number(e.target.value))}
                                className="border-primary/20 h-11"
                            />
                        </div>

                        <Button 
                            onClick={handleTransfer} 
                            disabled={isTransferring || !selectedProductId || !sourceWarehouse || !targetWarehouse || quantity <= 0}
                            className="bg-accent text-accent-foreground hover:bg-accent/90 h-11 font-bold text-sm uppercase w-full shadow-md"
                        >
                            {isTransferring ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ejecutar Intercambio"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {warehouses.map((wh) => (
                    <Card key={wh.name} className="overflow-hidden border-none shadow-md hover:shadow-lg transition-shadow">
                        <CardHeader className="bg-primary/5 pb-4">
                            <CardTitle className="flex items-center gap-2 text-xl text-primary uppercase font-headline">
                                <Warehouse className="h-5 w-5" />
                                {wh.name}
                            </CardTitle>
                            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Estatus Operativo Activo
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-black uppercase text-muted-foreground">Variedad</span>
                                    <span className="text-2xl font-black text-foreground">{wh.productCount}</span>
                                    <span className="text-[10px] text-muted-foreground">Productos distintos</span>
                                </div>
                                <div className="flex flex-col text-right">
                                    <span className="text-[10px] font-black uppercase text-muted-foreground">Volumen Total</span>
                                    <span className="text-2xl font-black text-primary">{wh.totalItems}</span>
                                    <span className="text-[10px] text-muted-foreground">Artículos en stock</span>
                                </div>
                            </div>
                            
                            <div className="pt-2">
                                <span className="text-[10px] font-black uppercase text-muted-foreground block mb-2">Unidades Manejadas</span>
                                <div className="flex flex-wrap gap-1">
                                    {Array.from(wh.units).map(unitItem => (
                                        unitItem && (
                                            <Badge key={unitItem} variant="secondary" className="text-[9px] bg-primary/10 text-primary border-none">
                                                {String(unitItem).toUpperCase()}
                                            </Badge>
                                        )
                                    ))}
                                </div>
                            </div>

                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full mt-4 group bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary font-bold"
                                onClick={() => setViewingWarehouse(wh.name)}
                            >
                                Ver Inventario Detallado
                                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </Button>
                        </CardContent>
                    </Card>
                ))}

                {warehouses.length === 0 && (
                    <Card className="col-span-full py-12 border-dashed">
                        <CardContent className="flex flex-col items-center justify-center text-center gap-2 opacity-50">
                            <Warehouse className="h-12 w-12 text-muted-foreground" />
                            <p className="font-bold">No hay bodegas registradas</p>
                            <p className="text-sm">Agregue ubicaciones en el formulario de nuevos productos.</p>
                        </CardContent>
                    </Card>
                )}
            </div>

            <Dialog open={!!viewingWarehouse} onOpenChange={(open) => !open && setViewingWarehouse(null)}>
                <DialogContent className="sm:max-w-4xl max-h-[95vh] flex flex-col p-0 overflow-hidden shadow-2xl border-primary/20">
                    <DialogHeader className="p-6 border-b bg-primary/5">
                        <DialogTitle className="flex items-center gap-2 text-2xl font-headline text-primary uppercase">
                            <Box className="h-6 w-6" />
                            INVENTARIO: {viewingWarehouse}
                        </DialogTitle>
                        <DialogDescription className="font-bold flex items-center gap-2 text-muted-foreground">
                            <ClipboardList className="h-4 w-4" />
                            Mostrando {warehouseProductsDetail.length} productos con existencia activa en esta bodega.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-hidden p-6 bg-card">
                        <ScrollArea type="always" className="h-[65vh] border rounded-lg shadow-inner bg-white pr-8">
                            <Table className="border-collapse">
                                <TableHeader className="bg-muted/80 sticky top-0 z-20 shadow-md">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="font-black text-primary/70 uppercase text-[11px] h-10">Producto</TableHead>
                                        <TableHead className="font-black text-primary/70 uppercase text-[11px] h-10">SKU</TableHead>
                                        <TableHead className="text-right font-black text-primary/70 uppercase text-[11px] h-10">Cantidad</TableHead>
                                        <TableHead className="font-black text-primary/70 uppercase text-[11px] h-10">Unidad</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {warehouseProductsDetail.map((prod) => (
                                        <TableRow key={prod.id} className="hover:bg-primary/5 transition-colors border-b border-muted/50">
                                            <TableCell className="font-bold text-sm py-4">{prod.name}</TableCell>
                                            <TableCell className="font-mono text-xs text-muted-foreground">{prod.sku}</TableCell>
                                            <TableCell className="text-right font-black text-primary text-xl tabular-nums">
                                                {prod.currentLoc?.quantity}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-[10px] uppercase font-bold border-primary/30 text-primary bg-primary/5">
                                                    {prod.currentLoc?.unit || 'Pieza'}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {warehouseProductsDetail.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-20 opacity-50">
                                                <div className="flex flex-col items-center gap-2">
                                                    <Box className="h-10 w-10 text-muted-foreground/30" />
                                                    <p className="font-bold">No hay productos con stock en esta bodega.</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    </div>

                    <DialogFooter className="p-4 border-t bg-muted/20 flex flex-wrap gap-2 sm:justify-end">
                        <Button variant="outline" onClick={() => setViewingWarehouse(null)} className="flex-1 sm:flex-none uppercase font-bold border-primary/20 hover:bg-primary/5">
                            Cerrar Inventario
                        </Button>
                        <Button 
                            variant="outline" 
                            onClick={exportWarehouseExcel}
                            className="flex-1 sm:flex-none gap-2 border-green-600/30 text-green-700 hover:bg-green-50 font-bold uppercase"
                        >
                            <TableIcon className="h-4 w-4" />
                            Excel
                        </Button>
                        <Button 
                            variant="outline" 
                            onClick={exportWarehousePDF}
                            className="flex-1 sm:flex-none gap-2 border-red-600/30 text-red-700 hover:bg-red-50 font-bold uppercase"
                        >
                            <FileDown className="h-4 w-4" />
                            PDF
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <StockLogDialog 
                open={isBitacoraOpen} 
                onOpenChange={setIsBitacoraOpen} 
                filterTransfers={true}
            />
        </div>
    );
}
