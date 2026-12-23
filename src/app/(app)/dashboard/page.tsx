'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader2, Package, AlertTriangle, FileSpreadsheet, CheckCircle2, ChevronRight, Search, Box, XCircle, Warehouse } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import * as XLSX from 'xlsx';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

export default function DashboardPage() {
    const db = useFirestore();
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const [isAlertsOpen, setIsAlertsOpen] = useState(false);
    const [alertFilter, setAlertFilter] = useState<'all' | 'low' | 'none'>('all');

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

    const filteredProducts = useMemo(() => {
        if (!searchTerm) return products;
        const term = searchTerm.toLowerCase();
        return products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.sku.toLowerCase().includes(term)
        );
    }, [products, searchTerm]);

    const handleExportAlertsExcel = () => {
        const productsToExport = alertFilter === 'none' ? outOfStockProducts : 
                               alertFilter === 'low' ? lowStockProducts : 
                               [...outOfStockProducts, ...lowStockProducts];
                               
        if (productsToExport.length === 0) return;
        
        const dataToExport = productsToExport.map(p => {
            const total = p.locations.reduce((s, l) => s + l.quantity, 0);
            return {
                'Producto': p.name,
                'SKU': p.sku,
                'Existencia Total': total,
                'Estatus': total === 0 ? 'AGOTADO' : 'STOCK BAJO',
                'Unidad': p.locations[0]?.unit || 'Pieza',
                'Mínimo Requerido': p.minStockThreshold || 10,
                'Bodega': p.locations[0]?.warehouse || 'N/A'
            };
        });

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Alertas_Stock");
        XLSX.writeFile(workbook, `Alertas_LUBATOL_${new Date().toISOString().split('T')[0]}.xlsx`);
        
        toast({
            title: "Excel generado",
            description: "El reporte se ha descargado con éxito.",
        });
    };

    const chartData = [
        { name: 'Nada de stock', value: outOfStockCount, color: '#ef4444' },
        { name: 'Poco stock', value: lowStockCount, color: '#f59e0b' },
        { name: 'Suficiente', value: sufficientStockCount, color: '#84cc16' },
    ];

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-3 max-w-[1400px] mx-auto pb-4 no-scrollbar">
            <div className="flex items-center justify-between">
                <h1 className="section-title text-xl text-white uppercase tracking-tighter">Tablero de almacén</h1>
                <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full border border-white/10">
                    <div className="h-1.5 w-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                    <span className="text-[9px] font-black text-white uppercase tracking-wider">Tiempo Real</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <Card className="border-none shadow-sm rounded-xl overflow-hidden bg-white">
                    <CardHeader className="pb-0 pt-3 px-4">
                        <CardTitle className="section-title text-[11px] text-primary uppercase">Disponibilidad</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-1 flex items-center justify-around py-3 gap-4">
                        <div className="relative h-28 w-28 shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={38}
                                        outerRadius={50}
                                        paddingAngle={0}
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
                                <span className="text-xl font-black text-[#1a1f36]">{products.length}</span>
                                <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-wider text-center leading-none">Total</span>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-start gap-2">
                                <div className="h-2 w-2 rounded-sm bg-[#ef4444] mt-0.5" />
                                <div>
                                    <div className="text-[10px] font-bold text-[#1a1f36] leading-none">{outOfStockCount} Agotados</div>
                                    <div className="text-[7px] font-bold text-muted-foreground">≈ {Math.round((outOfStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <div className="h-2 w-2 rounded-sm bg-[#f59e0b] mt-0.5" />
                                <div>
                                    <div className="text-[10px] font-bold text-[#1a1f36] leading-none">{lowStockCount} Bajo Stock</div>
                                    <div className="text-[7px] font-bold text-muted-foreground">≈ {Math.round((lowStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <div className="h-2 w-2 rounded-sm bg-[#84cc16] mt-0.5" />
                                <div>
                                    <div className="text-[10px] font-bold text-[#1a1f36] leading-none">{sufficientStockCount} Suficientes</div>
                                    <div className="text-[7px] font-bold text-muted-foreground">≈ {Math.round((sufficientStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm rounded-xl overflow-hidden bg-white">
                    <CardHeader className="pb-1 pt-3 px-4">
                        <CardTitle className="section-title text-[11px] text-primary uppercase">Atención prioritaria</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-3 space-y-2">
                        <div className="bg-[#fff7ed] p-2.5 rounded-lg flex items-center justify-between border border-orange-100">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1.5 rounded shadow-sm border border-orange-50">
                                    <Box className="h-3.5 w-3.5 text-[#f59e0b]" />
                                </div>
                                <div>
                                    <div className="text-[12px] font-black text-[#1a1f36] leading-none">
                                        {lowStockCount} artículos
                                    </div>
                                    <div className="text-[7px] font-bold text-orange-600 uppercase tracking-wider">
                                        Nivel bajo
                                    </div>
                                </div>
                            </div>
                            <Button 
                                size="sm" 
                                className="bg-[#f59e0b] hover:bg-[#f59e0b]/90 rounded-full h-6 px-2.5 font-black text-[8px] uppercase text-white border-none shadow-sm"
                                onClick={() => {
                                    setAlertFilter('low');
                                    setIsAlertsOpen(true);
                                }}
                            >
                                Revisar <ChevronRight className="ml-0.5 h-2 w-2" />
                            </Button>
                        </div>
                        <div className="bg-red-50 p-2.5 rounded-lg flex items-center justify-between border border-red-100">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1.5 rounded shadow-sm border border-red-50">
                                    <XCircle className="h-3.5 w-3.5 text-red-500" />
                                </div>
                                <div>
                                    <div className="text-[12px] font-black text-[#1a1f36] leading-none">
                                        {outOfStockCount} artículos
                                    </div>
                                    <div className="text-[7px] font-bold text-red-600 uppercase tracking-wider">
                                        Sin existencias
                                    </div>
                                </div>
                            </div>
                            <Button 
                                size="sm" 
                                className="bg-red-500 hover:bg-red-600 rounded-full h-6 px-2.5 font-black text-[8px] uppercase text-white border-none shadow-sm"
                                onClick={() => {
                                    setAlertFilter('none');
                                    setIsAlertsOpen(true);
                                }}
                            >
                                Revisar <ChevronRight className="ml-0.5 h-2 w-2" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-2">
                <Card className="border-none shadow-sm rounded-xl overflow-hidden bg-white">
                    <div className="p-3 border-b flex items-center justify-between gap-3 bg-white/50">
                        <div className="relative w-full max-w-[400px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Filtrar catálogo por nombre o SKU..." 
                                className="pl-11 h-10 bg-[#f8fafc] border-primary/10 focus:border-primary rounded-full text-[12px] font-medium"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Button onClick={handleExportAlertsExcel} variant="outline" className="border-green-600/30 text-green-700 hover:bg-green-50 font-black gap-2 h-10 px-4 rounded-lg text-[10px] uppercase tracking-wider">
                            <FileSpreadsheet className="h-4 w-4" />
                            Excel
                        </Button>
                    </div>
                    <CardContent className="p-0">
                        <ScrollArea type="always" className="h-[600px] w-full px-4 py-4">
                            <div className="space-y-3 pr-8">
                                {filteredProducts.map((product) => {
                                    const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                    const isOutOfStock = total === 0;
                                    const isLow = !isOutOfStock && total <= (product.minStockThreshold || 10);
                                    const unit = product.locations[0]?.unit || 'piezas';
                                    
                                    return (
                                        <div key={product.id} className="flex items-center bg-white border border-[#f1f5f9] hover:border-primary/20 hover:shadow-md transition-all rounded-xl p-4 gap-6 group relative">
                                            {/* Imagen del Producto */}
                                            <div className="w-16 h-16 bg-[#f8fafc] rounded-lg border flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-sm relative">
                                                {product.imageUrl ? (
                                                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                                ) : (
                                                    <Package className="h-8 w-8 text-muted-foreground/20" />
                                                )}
                                            </div>
                                            
                                            {/* Nombre y SKU */}
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-[15px] font-black text-[#1a1f36] truncate leading-tight group-hover:text-primary transition-colors uppercase tracking-tight">
                                                    {product.name}
                                                </h3>
                                                <p className="text-[11px] font-bold text-muted-foreground mt-1.5 uppercase tracking-widest bg-muted/40 w-fit px-2 rounded">
                                                    SKU: {product.sku}
                                                </p>
                                            </div>

                                            {/* Sección Bodega (Diseño ProductsTable) */}
                                            <div className="hidden sm:flex px-8 border-x border-[#f1f5f9] flex-col justify-center h-14 min-w-[180px]">
                                                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] leading-none flex items-center gap-1">
                                                    <Warehouse className="h-3 w-3" />
                                                    Bodega
                                                </span>
                                                <span className="font-black text-[#1a1f36] uppercase text-[12px] mt-2 truncate max-w-[150px]">
                                                    {product.locations[0]?.warehouse || 'ALMACÉN GRAL'}
                                                </span>
                                            </div>

                                            {/* Cantidad y Unidad */}
                                            <div className="flex items-baseline gap-1.5 px-6 min-w-[100px] justify-end">
                                                <span className={cn("text-2xl font-black", isOutOfStock ? "text-red-500" : "text-[#1a1f36]")}>{total}</span>
                                                <span className="text-[11px] font-black text-[#1a1f36] lowercase">{unit}</span>
                                            </div>

                                            {/* Badge de Estado con Icono */}
                                            <div className="shrink-0 min-w-[140px] flex items-center justify-end">
                                                <Badge className={cn(
                                                    "px-4 py-1.5 rounded-full font-black text-[11px] gap-2 border-none shadow-none uppercase tracking-tighter",
                                                    isOutOfStock ? "bg-red-100 text-red-700" : 
                                                    isLow ? "bg-orange-100 text-orange-700" : 
                                                    "bg-[#e7f5ed] text-[#2d9d5c]"
                                                )}>
                                                    {isOutOfStock ? <XCircle className="h-4 w-4" /> : isLow ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                                                    {isOutOfStock ? 'Sin stock' : isLow ? 'Bajo' : 'OK'}
                                                </Badge>
                                            </div>
                                        </div>
                                    );
                                })}

                                {filteredProducts.length === 0 && (
                                    <div className="py-20 text-center space-y-4 opacity-30">
                                        <Search className="h-16 w-16 mx-auto text-muted-foreground" />
                                        <p className="font-black text-base uppercase tracking-[0.3em]">Sin resultados en almacén</p>
                                    </div>
                                )}
                            </div>
                            <ScrollBar orientation="vertical" className="bg-muted/10 w-3" />
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>

            <Dialog open={isAlertsOpen} onOpenChange={setIsAlertsOpen}>
                <DialogContent className="max-w-xl overflow-hidden flex flex-col p-0 shadow-2xl border-primary/20">
                    <DialogHeader className={cn("p-4 border-b", alertFilter === 'none' ? "bg-red-50" : alertFilter === 'low' ? "bg-orange-50" : "bg-primary/5")}>
                        <DialogTitle className={cn("section-title text-lg", alertFilter === 'none' ? "text-red-600" : alertFilter === 'low' ? "text-orange-600" : "text-primary")}>
                            {alertFilter === 'none' ? 'Artículos sin stock (Crítico)' : 
                             alertFilter === 'low' ? 'Artículos con stock bajo' : 'Atención Prioritaria'}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="flex-1 p-4 bg-white overflow-y-auto max-h-[50vh]">
                        <div className="space-y-2">
                            {(() => {
                                const displayedItems = alertFilter === 'none' ? outOfStockProducts : 
                                                       alertFilter === 'low' ? lowStockProducts : 
                                                       [...outOfStockProducts, ...lowStockProducts];
                                if (displayedItems.length > 0) {
                                    return displayedItems.map(product => {
                                        const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                        const unit = product.locations[0]?.unit || 'piezas';
                                        return (
                                            <div key={product.id} className={cn("flex items-center justify-between p-3 border rounded-lg shadow-sm", total === 0 ? "bg-red-50/50 border-red-100" : "bg-orange-50/50 border-orange-100")}>
                                                <div className="flex items-center gap-3">
                                                    <div className="bg-white p-1.5 rounded shadow-sm border">
                                                        {total === 0 ? <XCircle className="h-4 w-4 text-red-500" /> : <AlertTriangle className="h-4 w-4 text-orange-500" />}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-[13px] text-[#1a1f36]">{product.name}</p>
                                                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">SKU: {product.sku}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className={cn("text-lg font-black", total === 0 ? "text-red-600" : "text-orange-600")}>{total} {unit}</p>
                                                </div>
                                            </div>
                                        );
                                    });
                                }
                                return null;
                            })()}
                        </div>
                    </div>
                    <DialogFooter className="p-4 border-t bg-muted/20">
                        <Button variant="outline" onClick={() => setIsAlertsOpen(false)} className="font-black text-[10px] uppercase h-8 px-6">Cerrar Ventana</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
