
'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader2, Package, AlertTriangle, FileSpreadsheet, FileText, CheckCircle2, ChevronRight, Search, Box, XCircle } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useToast } from '@/hooks/use-toast';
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

    // Artículos con NADA de stock (Cantidad = 0)
    const outOfStockProducts = useMemo(() => {
        return products.filter(p => {
            const total = p.locations.reduce((s, l) => s + l.quantity, 0);
            return total === 0;
        });
    }, [products]);

    // Artículos con POCO stock (Mayor a 0 pero menor o igual al umbral)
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
            <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-4 max-w-[1200px] mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h1 className="section-title text-xl">Tablero de almacén</h1>
                <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-full shadow-sm border border-muted">
                    <div className="h-1.5 w-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                    <span className="text-[10px] font-bold text-[#1a1f36]">Sincronizado en tiempo real</span>
                </div>
            </div>

            {/* Top Grid: Disponibilidad & Atención prioritaria */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Disponibilidad Chart */}
                <Card className="border-none shadow-sm rounded-xl overflow-hidden">
                    <CardHeader className="pb-0 pt-4 px-5">
                        <CardTitle className="section-title text-sm">Disponibilidad</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0 flex items-center justify-around py-4">
                        <div className="relative h-32 w-32 shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={45}
                                        outerRadius={60}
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
                                <span className="text-2xl font-black text-[#1a1f36]">{products.length}</span>
                                <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-wider text-center">Productos totales</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-start gap-3">
                                <div className="h-3 w-3 rounded-sm bg-[#ef4444] mt-0.5" />
                                <div>
                                    <div className="text-[11px] font-bold text-[#1a1f36]">{outOfStockCount} agotados (nada de stock)</div>
                                    <div className="text-[9px] font-bold text-muted-foreground">≈ {Math.round((outOfStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="h-3 w-3 rounded-sm bg-[#f59e0b] mt-0.5" />
                                <div>
                                    <div className="text-[11px] font-bold text-[#1a1f36]">{lowStockCount} artículos con poco stock</div>
                                    <div className="text-[9px] font-bold text-muted-foreground">≈ {Math.round((lowStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="h-3 w-3 rounded-sm bg-[#84cc16] mt-0.5" />
                                <div>
                                    <div className="text-[11px] font-bold text-[#1a1f36]">{sufficientStockCount} con stock suficiente</div>
                                    <div className="text-[9px] font-bold text-muted-foreground">≈ {Math.round((sufficientStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Atención prioritaria */}
                <Card className="border-none shadow-sm rounded-xl overflow-hidden">
                    <CardHeader className="pb-2 pt-4 px-5">
                        <CardTitle className="section-title text-sm">Atención prioritaria</CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4 space-y-3">
                        <div className="bg-[#fff7ed] p-3 rounded-lg flex items-center justify-between border border-orange-100">
                            <div className="flex items-center gap-3">
                                <div className="bg-white p-2 rounded-md shadow-sm">
                                    <Box className="h-4 w-4 text-[#f59e0b]" />
                                </div>
                                <div className="text-[10px] font-bold text-[#1a1f36] leading-tight w-40">
                                    {lowStockCount} artículos con poco stock
                                </div>
                            </div>
                            <Button 
                                size="sm" 
                                className="bg-[#f59e0b] hover:bg-[#f59e0b]/90 rounded-full h-7 px-3 font-bold text-[9px] uppercase text-white border-none"
                                onClick={() => {
                                    setAlertFilter('low');
                                    setIsAlertsOpen(true);
                                }}
                            >
                                Revisar <ChevronRight className="ml-1 h-3 w-3" />
                            </Button>
                        </div>
                        <div className="bg-red-50 p-3 rounded-lg flex items-center justify-between border border-red-100">
                            <div className="flex items-center gap-3">
                                <div className="bg-white p-2 rounded-md shadow-sm">
                                    <XCircle className="h-4 w-4 text-red-500" />
                                </div>
                                <div className="text-[10px] font-bold text-[#1a1f36] leading-tight w-40">
                                    {outOfStockCount} artículos con nada de stock
                                </div>
                            </div>
                            <Button 
                                size="sm" 
                                className="bg-red-500 hover:bg-red-600 rounded-full h-7 px-3 font-bold text-[9px] uppercase text-white border-none"
                                onClick={() => {
                                    setAlertFilter('none');
                                    setIsAlertsOpen(true);
                                }}
                            >
                                Revisar <ChevronRight className="ml-1 h-3 w-3" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Existencias */}
            <div className="space-y-3">
                <h2 className="section-title text-xl">Existencias</h2>

                <Card className="border-none shadow-sm rounded-xl overflow-hidden bg-white">
                    <div className="p-4 border-b flex items-center justify-between gap-6 bg-white/50">
                        <div className="relative w-full max-w-[450px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar por producto o SKU" 
                                className="pl-11 h-11 bg-[#f8fafc] border-primary/10 focus:border-primary rounded-full text-[13px]"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-3">
                            <Button variant="outline" className="border-green-600/30 text-green-700 hover:bg-green-50 font-black gap-2 h-10 px-5 rounded-lg text-[10px] uppercase tracking-wider">
                                <FileSpreadsheet className="h-4 w-4" />
                                Exportar Excel
                            </Button>
                            <Button variant="outline" className="border-primary/30 text-primary hover:bg-[#fde7ec] font-black gap-2 h-10 px-5 rounded-lg text-[10px] uppercase tracking-wider">
                                <FileText className="h-4 w-4" />
                                Exportar PDF
                            </Button>
                        </div>
                    </div>
                    <CardContent className="p-0">
                        <ScrollArea type="always" className="h-[500px] w-full">
                            <div className="p-4 space-y-3">
                                {filteredProducts.map((product) => {
                                    const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                    const isOutOfStock = total === 0;
                                    const isLow = !isOutOfStock && total <= (product.minStockThreshold || 10);
                                    const unit = product.locations[0]?.unit || 'piezas';
                                    
                                    return (
                                        <div key={product.id} className="flex items-center bg-white border border-[#f1f5f9] hover:border-primary/20 hover:shadow-md transition-all rounded-xl p-4 gap-6 group">
                                            <div className="w-16 h-16 bg-[#f8fafc] rounded-lg border flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-sm">
                                                {product.imageUrl ? (
                                                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                                ) : (
                                                    <Package className="h-8 w-8 text-muted-foreground/20" />
                                                )}
                                            </div>
                                            
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-[15px] font-black text-[#1a1f36] truncate leading-tight group-hover:text-primary transition-colors">{product.name}</h3>
                                                <p className="text-[11px] font-bold text-muted-foreground mt-1.5 uppercase tracking-widest bg-muted/40 w-fit px-2 rounded">SKU: {product.sku}</p>
                                            </div>

                                            <div className="px-8 border-x border-[#f1f5f9] flex flex-col justify-center h-14">
                                                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] leading-none">Bodega</span>
                                                <span className="font-black text-[#1a1f36] uppercase text-[12px] mt-2 truncate max-w-[150px]">
                                                    {product.locations[0]?.warehouse || 'OFICINA 1'}
                                                </span>
                                            </div>

                                            <div className="flex items-baseline gap-1.5 px-6 min-w-[100px] justify-end">
                                                <span className={cn("text-2xl font-black", isOutOfStock ? "text-red-500" : "text-[#1a1f36]")}>{total}</span>
                                                <span className="text-[11px] font-black text-[#1a1f36] lowercase">{unit}</span>
                                            </div>

                                            <div className="shrink-0 min-w-[120px] flex justify-end">
                                                <Badge className={cn(
                                                    "px-4 py-1.5 rounded-full font-black text-[11px] gap-2 border-none shadow-none uppercase tracking-tighter",
                                                    isOutOfStock ? "bg-red-100 text-red-700" : 
                                                    isLow ? "bg-orange-100 text-orange-700" : 
                                                    "bg-[#e7f5ed] text-[#2d9d5c]"
                                                )}>
                                                    {isOutOfStock ? <XCircle className="h-4 w-4" /> : 
                                                     isLow ? <AlertTriangle className="h-4 w-4" /> : 
                                                     <CheckCircle2 className="h-4 w-4" />}
                                                    {isOutOfStock ? 'Sin stock' : isLow ? 'Stock bajo' : 'En stock'}
                                                </Badge>
                                            </div>
                                        </div>
                                    );
                                })}

                                {filteredProducts.length === 0 && (
                                    <div className="py-32 text-center space-y-4 opacity-30">
                                        <Search className="h-16 w-16 mx-auto text-muted-foreground" />
                                        <p className="font-black text-base uppercase tracking-[0.3em]">Sin resultados en almacén</p>
                                    </div>
                                )}
                            </div>
                            <ScrollBar orientation="vertical" className="bg-muted/10" />
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>

            {/* Modal de Alertas */}
            <Dialog open={isAlertsOpen} onOpenChange={setIsAlertsOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col p-0 shadow-2xl border-primary/20">
                    <DialogHeader className={cn(
                        "p-6 border-b",
                        alertFilter === 'none' ? "bg-red-50" : alertFilter === 'low' ? "bg-orange-50" : "bg-primary/5"
                    )}>
                        <DialogTitle className={cn(
                            "section-title text-xl",
                            alertFilter === 'none' ? "text-red-600" : alertFilter === 'low' ? "text-orange-600" : "text-primary"
                        )}>
                            {alertFilter === 'none' ? 'Artículos sin stock (Nada de stock)' : 
                             alertFilter === 'low' ? 'Artículos con stock bajo' : 'Atención Prioritaria'}
                        </DialogTitle>
                        <DialogDescription className="font-bold text-muted-foreground">
                            {alertFilter === 'none' ? 'Productos con existencia cero que requieren compra inmediata.' : 
                             'Productos con existencias críticas que requieren reposición.'}
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="flex-1 overflow-hidden p-6 bg-white">
                        <ScrollArea type="always" className="h-[400px] w-full pr-4">
                            <div className="space-y-3">
                                {(() => {
                                    const displayedItems = alertFilter === 'none' ? outOfStockProducts : 
                                                           alertFilter === 'low' ? lowStockProducts : 
                                                           [...outOfStockProducts, ...lowStockProducts];

                                    if (displayedItems.length > 0) {
                                        return displayedItems.map(product => {
                                            const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                            const unit = product.locations[0]?.unit || 'piezas';
                                            return (
                                                <div key={product.id} className={cn(
                                                    "flex items-center justify-between p-4 border rounded-xl transition-shadow hover:shadow-md",
                                                    total === 0 ? "bg-red-50/50 border-red-100" : "bg-orange-50/50 border-orange-100"
                                                )}>
                                                    <div className="flex items-center gap-4">
                                                        <div className="bg-white p-2 rounded-lg shadow-sm border">
                                                            {total === 0 ? <XCircle className="h-5 w-5 text-red-500" /> : <AlertTriangle className="h-5 w-5 text-orange-500" />}
                                                        </div>
                                                        <div>
                                                            <p className="font-black text-[14px] text-[#1a1f36]">{product.name}</p>
                                                            <p className="text-[10px] font-bold text-muted-foreground uppercase">SKU: {product.sku}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className={cn("text-xl font-black", total === 0 ? "text-red-600" : "text-orange-600")}>{total} {unit}</p>
                                                        <p className="text-[9px] font-black text-muted-foreground uppercase">Mínimo: {product.minStockThreshold || 10}</p>
                                                    </div>
                                                </div>
                                            );
                                        });
                                    } else {
                                        return (
                                            <div className="py-20 text-center flex flex-col items-center gap-3 opacity-50">
                                                <CheckCircle2 className="h-12 w-12 text-green-500" />
                                                <p className="font-black text-sm uppercase tracking-widest text-[#1a1f36]">No hay artículos en esta categoría</p>
                                            </div>
                                        );
                                    }
                                })()}
                            </div>
                        </ScrollArea>
                    </div>

                    <DialogFooter className="p-4 border-t bg-muted/20 flex items-center justify-between gap-2">
                        <Button 
                            variant="outline" 
                            onClick={handleExportAlertsExcel}
                            className="font-black text-[11px] uppercase border-green-600/30 text-green-700 hover:bg-green-50 gap-2 h-9"
                        >
                            <FileSpreadsheet className="h-4 w-4" />
                            Descargar Excel
                        </Button>
                        <Button 
                            variant="outline" 
                            onClick={() => setIsAlertsOpen(false)}
                            className="font-black text-[11px] uppercase border-primary/20 hover:bg-primary/5 h-9 px-8"
                        >
                            Cerrar Ventana
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
