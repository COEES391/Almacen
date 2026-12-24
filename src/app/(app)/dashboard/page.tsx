'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader2, Package, AlertTriangle, FileSpreadsheet, FileText, CheckCircle2, Search, Box, XCircle, Warehouse, ClipboardList, MoreHorizontal } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function DashboardPage() {
    const db = useFirestore();
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const [isAlertsOpen, setIsAlertsOpen] = useState(false);
    const [alertFilter, setAlertFilter] = useState<'all' | 'low' | 'none'>('all');
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
    const [isMounted, setIsMounted] = useState(false);

    const oilPlaceholder = PlaceHolderImages.find(p => p.id === 'oil-product-placeholder')?.imageUrl;

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsData, isLoading } = useCollection<Product>(productsQuery);
    const products = productsData || [];

    const outOfStockProducts = useMemo(() => {
        return products.filter(p => {
            const total = p.locations.reduce((s, l) => s + l.quantity, 0);
            return total === 0;
        });
    }, [products]);

    const lowStockProducts = useMemo(() => {
        return products.filter(p => {
            const total = p.locations.reduce((s, l) => s + l.quantity, 0);
            return total > 0 && total <= (p.minStockThreshold || 10);
        });
    }, [products]);

    const outOfStockCount = outOfStockProducts.length;
    const lowStockCount = lowStockProducts.length;
    const sufficientStockCount = products.length - (outOfStockCount + lowStockCount);

    const uniqueWarehouses = useMemo(() => {
        const warehouses = new Set<string>();
        products.forEach(p => {
            p.locations?.forEach(loc => {
                if (loc.warehouse) warehouses.add(loc.warehouse);
            });
        });
        return Array.from(warehouses).sort();
    }, [products]);

    const filteredProducts = useMemo(() => {
        let list = products;

        if (selectedWarehouse !== 'all') {
            list = list.filter(p => 
                p.locations?.some(loc => loc.warehouse === selectedWarehouse)
            );
        }

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            list = list.filter(p => 
                p.name.toLowerCase().includes(term) || 
                p.sku.toLowerCase().includes(term)
            );
        }
        return list;
    }, [products, searchTerm, selectedWarehouse]);

    const handleExportExcel = () => {
        const dataToExport = filteredProducts.map(p => ({
            'Producto': p.name,
            'SKU': p.sku,
            'Existencia Total': p.locations.reduce((s, l) => s + l.quantity, 0),
            'Estatus': p.locations.reduce((s, l) => s + l.quantity, 0) === 0 ? 'AGOTADO' : 'STOCK BAJO',
            'Unidad': p.locations[0]?.unit || 'Pieza',
            'Bodega': p.locations[0]?.warehouse || 'N/A'
        }));

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
        XLSX.writeFile(workbook, `Catalogo_LUBATOL_${new Date().toISOString().split('T')[0]}.xlsx`);
        
        toast({ title: "Excel generado", description: "Descarga exitosa." });
    };

    const handleExportPDF = () => {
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
            head: [['Producto', 'SKU', 'Bodegas', 'Existencia', 'Unidad']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [106, 27, 49] },
        });
        doc.save("Catalogo_LUBATOL_PRO.pdf");
        toast({ title: "PDF generado", description: "Descarga exitosa." });
    };

    const chartData = [
        { name: 'Sin stock', value: outOfStockCount, color: '#ef4444' },
        { name: 'Bajo stock', value: lowStockCount, color: '#f59e0b' },
        { name: 'Suficiente', value: sufficientStockCount, color: '#84cc16' },
    ];

    if (isLoading || !isMounted) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[calc(100vh-2rem)] space-y-4 overflow-hidden">
            {/* Header */}
            <div className="flex-none flex items-center justify-between">
                <h1 className="text-xl font-black text-[#6a1b31] uppercase tracking-tighter italic">
                    <span className="border-l-4 border-accent pl-3">TABLERO DE ALMACÉN</span>
                </h1>
                <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full border border-white/10">
                    <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[9px] font-black text-[#6a1b31] uppercase tracking-wider">Tiempo Real</span>
                </div>
            </div>

            {/* Top Grid */}
            <div className="flex-none grid grid-cols-1 lg:grid-cols-5 gap-4">
                <Card className="lg:col-span-3 border-none shadow-md rounded-2xl bg-white overflow-hidden">
                    <CardHeader className="py-2 px-4 border-b bg-primary/5">
                        <CardTitle className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
                            <Box className="h-3 w-3" /> Disponibilidad
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="py-2 flex items-center justify-around">
                        <div className="relative h-20 w-20 shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={28}
                                        outerRadius={38}
                                        paddingAngle={2}
                                        dataKey="value"
                                        stroke="none"
                                        startAngle={90}
                                        endAngle={450}
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-lg font-black text-primary">{products.length}</span>
                                <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-widest">Total</span>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-1">
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-[#ef4444]" />
                                <span className="text-[10px] font-black text-primary">{outOfStockCount} Agotados</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                                <span className="text-[10px] font-black text-primary">{lowStockCount} Bajo Stock</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-[#84cc16]" />
                                <span className="text-[10px] font-black text-primary">{sufficientStockCount} Suficientes</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2 border-none shadow-md rounded-2xl bg-white overflow-hidden">
                    <CardHeader className="py-2 px-4 border-b bg-primary/5">
                        <CardTitle className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
                            <AlertTriangle className="h-3 w-3" /> Atención Prioritaria
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="py-2 px-4 space-y-2">
                        <div className="bg-orange-50 border border-orange-100 p-1.5 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1 rounded shadow-sm"><Box className="h-4 w-4 text-orange-500" /></div>
                                <div>
                                    <div className="text-[12px] font-black text-primary">{lowStockCount} artículos</div>
                                    <div className="text-[7px] font-bold text-orange-600 uppercase tracking-tighter">Nivel Bajo</div>
                                </div>
                            </div>
                            <Button size="sm" onClick={() => { setAlertFilter('low'); setIsAlertsOpen(true); }} className="h-5 rounded-full bg-orange-500 hover:bg-orange-600 text-[7px] font-black uppercase px-2">Revisar</Button>
                        </div>
                        <div className="bg-red-50 border border-red-100 p-1.5 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1 rounded shadow-sm"><XCircle className="h-4 w-4 text-red-500" /></div>
                                <div>
                                    <div className="text-[12px] font-black text-primary">{outOfStockCount} artículos</div>
                                    <div className="text-[7px] font-bold text-red-600 uppercase tracking-tighter">Sin Existencias</div>
                                </div>
                            </div>
                            <Button size="sm" onClick={() => { setAlertFilter('none'); setIsAlertsOpen(true); }} className="h-5 rounded-full bg-red-500 hover:bg-red-600 text-[7px] font-black uppercase px-2">Revisar</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Catalog Section */}
            <Card className="flex-1 min-0 flex flex-col border-none shadow-md rounded-2xl bg-white overflow-hidden">
                <CardHeader className="flex-none py-2 px-4 border-b bg-primary/5">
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

                <div className="flex-none p-2 border-b flex flex-col xl:flex-row items-center justify-between gap-2 bg-white">
                    <div className="flex flex-col md:flex-row items-center gap-2 w-full flex-1">
                        <div className="relative flex-1 w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar por producto o SKU..." 
                                className="pl-9 h-8 bg-[#f8fafc] border-primary/10 rounded-full text-[10px] font-medium"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="w-full md:w-[180px] shrink-0">
                            {isMounted && (
                                <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                                    <SelectTrigger className="h-8 bg-[#f8fafc] border-primary/10 rounded-full text-[10px] px-4 font-bold text-primary">
                                        <div className="flex items-center gap-2">
                                            <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                                            <SelectValue placeholder="Bodega" />
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="all" className="font-bold text-[10px]">Todas las Bodegas</SelectItem>
                                        {uniqueWarehouses.map(w => (
                                            <SelectItem key={w} value={w} className="text-[10px]">{w}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2 w-full xl:w-auto justify-center sm:justify-end">
                        <Button onClick={handleExportExcel} variant="outline" className="border-green-600/30 text-green-700 font-black gap-1.5 h-8 px-3 rounded-xl text-[8px] uppercase">
                            <FileSpreadsheet className="h-3.5 w-3.5" /> EXCEL
                        </Button>
                        <Button onClick={handleExportPDF} variant="outline" className="border-primary/30 text-primary font-black gap-1.5 h-8 px-3 rounded-xl text-[8px] uppercase">
                            <FileText className="h-3.5 w-3.5" /> PDF
                        </Button>
                    </div>
                </div>

                <CardContent className="flex-1 min-h-0 p-0 overflow-hidden">
                    <ScrollArea type="always" className="h-full w-full bg-white pr-4">
                        <div className="p-3 space-y-2 pb-20">
                            {filteredProducts.map((product) => {
                                const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                const isOutOfStock = total === 0;
                                const isLow = !isOutOfStock && total <= (product.minStockThreshold || 10);
                                const unit = product.locations[0]?.unit || 'piezas';
                                
                                return (
                                    <div key={product.id} className="flex items-center bg-white border border-[#f1f5f9] hover:border-primary/20 hover:shadow-sm transition-all rounded-xl p-2.5 gap-4 group">
                                        <div className="w-12 h-12 bg-[#f8fafc] rounded-lg flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-sm border border-muted/20">
                                            <img 
                                                src={product.imageUrl || oilPlaceholder} 
                                                alt={product.name} 
                                                className="h-full w-full object-contain" 
                                                data-ai-hint="motor oil bottle"
                                            />
                                        </div>
                                        
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-[12px] font-black text-[#6a1b31] truncate uppercase tracking-tight group-hover:text-accent transition-colors">
                                                {product.name}
                                            </h3>
                                            <p className="text-[9px] font-bold text-muted-foreground mt-0.5 uppercase tracking-widest bg-muted/40 w-fit px-1.5 rounded">
                                                SKU: {product.sku}
                                            </p>
                                        </div>

                                        <div className="hidden md:flex px-4 border-x border-[#f1f5f9] flex-col justify-center min-w-[140px]">
                                            <span className="text-[7px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                                                <Warehouse className="h-2.5 w-2.5" /> BODEGA
                                            </span>
                                            <span className="font-black text-[#6a1b31] uppercase text-[10px] mt-0.5 truncate">
                                                {product.locations[0]?.warehouse || 'ALMACÉN GRAL'}
                                            </span>
                                        </div>

                                        <div className="flex items-baseline gap-1 min-w-[80px] justify-end">
                                            <span className={cn("text-lg font-black", isOutOfStock ? "text-red-500" : "text-[#6a1b31]")}>{total}</span>
                                            <span className="text-[9px] font-black text-[#6a1b31] lowercase">{unit}</span>
                                        </div>

                                        <div className="shrink-0 min-w-[100px] flex items-center justify-end gap-1.5">
                                            <Badge className={cn(
                                                "px-2 py-0.5 rounded-full font-black text-[9px] gap-1 border-none shadow-none uppercase tracking-tighter",
                                                isLow || isOutOfStock ? "bg-red-100 text-red-700" : "bg-[#e7f5ed] text-[#2d9d5c]"
                                            )}>
                                                {isLow || isOutOfStock ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                                                <span>{isOutOfStock ? 'Sin stock' : isLow ? 'Stock bajo' : 'En stock'}</span>
                                            </Badge>
                                            
                                            <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-primary/10 text-[#1a1f36]">
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                            
                            {filteredProducts.length === 0 && (
                                <div className="py-12 text-center opacity-30">
                                    <Package className="h-10 w-10 mx-auto mb-2" />
                                    <p className="font-black text-[10px] uppercase tracking-[0.2em]">Sin resultados</p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>

            <Dialog open={isAlertsOpen} onOpenChange={setIsAlertsOpen}>
                <DialogContent className="max-w-xl p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
                    <DialogHeader className={cn("p-4", alertFilter === 'none' ? "bg-red-50" : alertFilter === 'low' ? "bg-orange-50" : "bg-primary/5")}>
                        <div className="flex items-center gap-3">
                            {alertFilter === 'none' ? <XCircle className="h-6 w-6 text-red-600" /> : <AlertTriangle className="h-6 w-6 text-orange-600" />}
                            <DialogTitle className={cn("text-lg font-black uppercase tracking-tight", alertFilter === 'none' ? "text-red-600" : "text-orange-600")}>
                                {alertFilter === 'none' ? 'Artículos sin stock' : 'Artículos con stock bajo'}
                            </DialogTitle>
                        </div>
                    </DialogHeader>
                    <div className="p-4 bg-white max-h-[60vh] overflow-y-auto">
                        <div className="space-y-2">
                            {(alertFilter === 'none' ? outOfStockProducts : lowStockProducts).map(product => {
                                const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                return (
                                    <div key={product.id} className="flex items-center justify-between p-3 border rounded-xl bg-muted/10">
                                        <div>
                                            <p className="font-black text-[13px] text-[#6a1b31]">{product.name}</p>
                                            <p className="text-[9px] font-bold text-muted-foreground uppercase">SKU: {product.sku}</p>
                                        </div>
                                        <p className={cn("text-lg font-black", total === 0 ? "text-red-600" : "text-orange-600")}>
                                            {total} {product.locations[0]?.unit || 'piezas'}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    <DialogFooter className="p-4 bg-muted/5 border-t">
                        <Button variant="outline" onClick={() => setIsAlertsOpen(false)} className="w-full font-black text-[10px] uppercase rounded-xl">Cerrar</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
