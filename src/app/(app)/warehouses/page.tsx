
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
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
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
            headStyles: { fillColor: [106, 27, 49] },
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
        <ScrollArea className="h-[calc(100vh-2rem)] w-full">
            <div className="flex flex-col gap-4 max-w-[1400px] mx-auto p-4 pr-6 pb-20">
                <div className="flex flex-col md:flex-row justify-end items-start md:items-center gap-2">
                    <div className="w-full md:w-auto flex justify-end">
                        <Button 
                            variant="outline" 
                            size="sm"
                            className="gap-2 border-primary/20 hover:bg-primary/5 h-8 text-[10px] font-bold uppercase"
                            onClick={() => setIsBitacoraOpen(true)}
                        >
                            <History className="h-4 w-4 text-primary" />
                            Ver Bitácora de Movimientos
                        </Button>
                    </div>
                </div>

                <Card className="border shadow-sm">
                    <CardHeader className="bg-primary/5 py-3 px-4">
                        <CardTitle className="text-sm font-headline flex items-center gap-2 text-primary uppercase">
                            <RefreshCw className="h-4 w-4" />
                            Sistema de Intercambio / Transferencia de Productos
                        </CardTitle>
                        <CardDescription className="text-[10px] font-bold">
                            Mueva existencias de una bodega a otra basándose en el catálogo autorizado de LUBATOL PRO.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="py-4 px-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                            <div className="space-y-1.5">
                                <label className="text-[9px] font-black uppercase text-muted-foreground">Seleccionar Insumo (SKU)</label>
                                <div className="space-y-1">
                                    <div className="relative">
                                        <Input 
                                            placeholder="Buscar..." 
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="border-primary/20 h-8 text-[10px] pr-8"
                                        />
                                        <Barcode className="absolute right-2 top-2 h-4 w-4 text-muted-foreground" />
                                    </div>
                                    <Select value={selectedProductId} onValueChange={handleProductChange}>
                                        <SelectTrigger className="border-primary/20 h-9 text-[11px]">
                                            <SelectValue placeholder={selectedProduct ? selectedProduct.name : "Elija un producto..."} />
                                        </SelectTrigger>
                                        <SelectContent className="max-h-[250px] overflow-y-auto">
                                            {filteredProductsForSelect.map(p => (
                                                <SelectItem key={p.id} value={p.id} className="text-[11px]">{p.name} ({p.sku})</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[9px] font-black uppercase text-muted-foreground">Origen</label>
                                <Select value={sourceWarehouse} onValueChange={(val) => {
                                    setSourceWarehouse(val);
                                    const currentLoc = selectedProduct?.locations.find(l => l.warehouse === val);
                                    if (currentLoc && currentLoc.unit) setUnit(currentLoc.unit);
                                }}>
                                    <SelectTrigger className="border-primary/20 h-9 text-[11px]">
                                        <SelectValue placeholder="Origen..." />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[250px] overflow-y-auto">
                                        {availableSourceWarehouses.map(loc => (
                                            <SelectItem key={loc.warehouse} value={loc.warehouse} className="text-[11px]">
                                                {loc.warehouse} ({loc.quantity} {loc.unit})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[9px] font-black uppercase text-muted-foreground">Destino</label>
                                <Select value={targetWarehouse} onValueChange={setTargetWarehouse}>
                                    <SelectTrigger className="border-primary/20 h-9 text-[11px]">
                                        <SelectValue placeholder="Destino..." />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[250px] overflow-y-auto">
                                        {allRegisteredWarehouses.map(w => (
                                            <SelectItem key={w} value={w} className="text-[11px]">{w}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[9px] font-black uppercase text-muted-foreground">Cant. ({unit})</label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={quantity}
                                    onChange={(e) => setQuantity(Number(e.target.value))}
                                    className="border-primary/20 h-9 text-[11px]"
                                />
                            </div>

                            <Button 
                                onClick={handleTransfer} 
                                disabled={isTransferring || !selectedProductId || !sourceWarehouse || !targetWarehouse || quantity <= 0}
                                className="bg-accent text-accent-foreground hover:bg-accent/90 h-9 font-black text-[10px] uppercase w-full shadow-sm"
                            >
                                {isTransferring ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ejecutar Intercambio"}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {warehouses.map((wh) => (
                        <Card key={wh.name} className="overflow-hidden border shadow-sm hover:shadow-md transition-shadow">
                            <CardHeader className="bg-primary/5 py-3 px-4">
                                <CardTitle className="flex items-center gap-2 text-sm text-primary uppercase font-headline">
                                    <Warehouse className="h-4 w-4" />
                                    {wh.name}
                                </CardTitle>
                                <CardDescription className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">
                                    Estatus Operativo Activo
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="py-4 px-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="text-[8px] font-black uppercase text-muted-foreground tracking-tighter">Variedad</span>
                                        <span className="text-xl font-black text-foreground">{wh.productCount}</span>
                                        <span className="text-[9px] text-muted-foreground font-bold">SKUS</span>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-[8px] font-black uppercase text-muted-foreground tracking-tighter">Volumen Total</span>
                                        <span className="text-xl font-black text-primary">{wh.totalItems}</span>
                                        <span className="text-[9px] text-muted-foreground font-bold uppercase">Unidades</span>
                                    </div>
                                </div>
                                
                                <div>
                                    <span className="text-[8px] font-black uppercase text-muted-foreground block mb-1.5 tracking-tighter">Unidades Manejadas</span>
                                    <div className="flex flex-wrap gap-1">
                                        {Array.from(wh.units).map(unitItem => (
                                            unitItem && (
                                                <Badge key={unitItem} variant="secondary" className="text-[8px] bg-primary/10 text-primary border-none px-1.5 py-0 h-4 font-black">
                                                    {String(unitItem).toUpperCase()}
                                                </Badge>
                                            )
                                        ))}
                                    </div>
                                </div>

                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="w-full h-8 group bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary font-black text-[9px] uppercase mt-2"
                                    onClick={() => setViewingWarehouse(wh.name)}
                                >
                                    Ver Inventario Detallado
                                    <ArrowRight className="ml-2 h-3 w-3 transition-transform group-hover:translate-x-1" />
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Dialog open={!!viewingWarehouse} onOpenChange={(open) => !open && setViewingWarehouse(null)}>
                    <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-2xl border-primary/20">
                        <DialogHeader className="p-4 border-b bg-primary/5">
                            <DialogTitle className="flex items-center gap-2 text-lg font-headline text-primary uppercase">
                                <Box className="h-5 w-5" />
                                INVENTARIO: {viewingWarehouse}
                            </DialogTitle>
                            <DialogDescription className="text-xs font-bold text-muted-foreground uppercase">
                                Mostrando {warehouseProductsDetail.length} productos con existencia activa.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="flex-1 overflow-hidden p-4 bg-card">
                            <ScrollArea type="always" className="h-[60vh] border rounded-lg bg-white pr-6">
                                <Table>
                                    <TableHeader className="bg-muted/80 sticky top-0 z-20 shadow-sm">
                                        <TableRow>
                                            <TableHead className="font-black text-primary/70 uppercase text-[9px] h-8">Producto</TableHead>
                                            <TableHead className="font-black text-primary/70 uppercase text-[9px] h-8">SKU</TableHead>
                                            <TableHead className="text-right font-black text-primary/70 uppercase text-[9px] h-8">Cantidad</TableHead>
                                            <TableHead className="font-black text-primary/70 uppercase text-[9px] h-8">Unidad</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {warehouseProductsDetail.map((prod) => (
                                            <TableRow key={prod.id} className="hover:bg-primary/5 border-b border-muted/50">
                                                <TableCell className="font-bold text-[11px] py-3">{prod.name}</TableCell>
                                                <TableCell className="font-mono text-[9px] text-muted-foreground">{prod.sku}</TableCell>
                                                <TableCell className="text-right font-black text-primary text-lg">
                                                    {prod.currentLoc?.quantity}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="text-[8px] uppercase font-black border-primary/30 text-primary bg-primary/5 h-4">
                                                        {prod.currentLoc?.unit}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </div>

                        <DialogFooter className="p-3 border-t bg-muted/20 flex flex-wrap gap-2 sm:justify-end">
                            <Button variant="outline" size="sm" onClick={() => setViewingWarehouse(null)} className="h-8 uppercase font-black text-[9px] border-primary/20 hover:bg-primary/5">
                                Cerrar
                            </Button>
                            <Button variant="outline" size="sm" onClick={exportWarehouseExcel} className="h-8 gap-2 border-green-600/30 text-green-700 font-black text-[9px] uppercase">
                                Excel
                            </Button>
                            <Button variant="outline" size="sm" onClick={exportWarehousePDF} className="h-8 gap-2 border-red-600/30 text-red-700 font-black text-[9px] uppercase">
                                PDF
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <StockLogDialog open={isBitacoraOpen} onOpenChange={setIsBitacoraOpen} filterTransfers={true} />
                <ScrollBar orientation="vertical" />
            </div>
        </ScrollArea>
    );
}
