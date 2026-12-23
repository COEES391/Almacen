'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader2, Package, AlertTriangle, FileSpreadsheet, CheckCircle2, Search, Box, XCircle, Warehouse, ClipboardList } from 'lucide-react';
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
        { name: 'Sin stock', value: outOfStockCount, color: '#ef4444' },
        { name: 'Bajo stock', value: lowStockCount, color: '#f59e0b' },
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
        <div className="space-y-4 max-w-[1400px] mx-auto pb-24">
            <div className="flex items-center justify-between">
                <h1 className="text-xl font-black text-white uppercase tracking-tighter italic">
                    <span className="border-l-4 border-accent pl-3">TABLERO DE ALMACÉN</span>
                </h1>
                <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full border border-white/10">
                    <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[9px] font-black text-white uppercase tracking-wider">Tiempo Real</span>
                </div>
            </div>

            {/* Top Stats Section */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <Card className="lg:col-span-3 border-none shadow-md rounded-2xl bg-white overflow-hidden">
                    <CardHeader className="py-2 px-4 border-b bg-primary/5">
                        <CardTitle className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
                            <Box className="h-3 w-3" /> Disponibilidad
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="py-3 flex items-center justify-around">
                        <div className="relative h-24 w-24 shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={32}
                                        outerRadius={44}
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
                        <div className="grid grid-cols-1 gap-1.5">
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
                    <CardContent className="py-3 px-4 space-y-2">
                        <div className="bg-orange-50 border border-orange-100 p-2 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1 rounded shadow-sm"><Box className="h-4 w-4 text-orange-500" /></div>
                                <div>
                                    <div className="text-[13px] font-black text-primary">{lowStockCount} artículos</div>
                                    <div className="text-[8px] font-bold text-orange-600 uppercase tracking-tighter">Nivel Bajo</div>
                                </div>
                            </div>
                            <Button size="sm" onClick={() => { setAlertFilter('low'); setIsAlertsOpen(true); }} className="h-6 rounded-full bg-orange-500 hover:bg-orange-600 text-[8px] font-black uppercase">Revisar</Button>
                        </div>
                        <div className="bg-red-50 border border-red-100 p-2 rounded-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1 rounded shadow-sm"><XCircle className="h-4 w-4 text-red-500" /></div>
                                <div>
                                    <div className="text-[13px] font-black text-primary">{outOfStockCount} artículos</div>
                                    <div className="text-[8px] font-bold text-red-600 uppercase tracking-tighter">Sin Existencias</div>
                                </div>
                            </div>
                            <Button size="sm" onClick={() => { setAlertFilter('none'); setIsAlertsOpen(true); }} className="h-6 rounded-full bg-red-500 hover:bg-red-600 text-[8px] font-black uppercase">Revisar</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Inventory List Section - Rectangular and complete view */}
            <Card className="border-none shadow-md rounded-2xl bg-white overflow-hidden flex flex-col mb-12">
                <CardHeader className="py-2 px-4 border-b bg-primary/5 flex-shrink-0">
                    <CardTitle className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
                        <ClipboardList className="h-3 w-3" /> Catálogo de Existencias en Tiempo Real
                    </CardTitle>
                </CardHeader>
                <div className="p-3 border-b flex items-center justify-between gap-4 bg-white flex-shrink-0">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Filtrar catálogo por nombre o SKU..." 
                            className="pl-11 h-10 bg-[#f8fafc] border-primary/10 rounded-full text-[12px] font-medium"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Button onClick={handleExportAlertsExcel} variant="outline" className="border-green-600/30 text-green-700 font-black gap-2 h-10 px-4 rounded-xl text-[10px] uppercase">
                        <FileSpreadsheet className="h-4 w-4" /> EXCEL
                    </Button>
                </div>
                <CardContent className="p-0 flex-1 overflow-hidden">
                    <ScrollArea type="always" className="h-[400px] w-full bg-white pr-4">
                        <div className="p-4 space-y-3 pb-40">
                            {filteredProducts.map((product) => {
                                const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                const isOutOfStock = total === 0;
                                const isLow = !isOutOfStock && total <= (product.minStockThreshold || 10);
                                const unit = product.locations[0]?.unit || 'piezas';
                                
                                return (
                                    <div key={product.id} className="flex items-center bg-white border border-[#f1f5f9] hover:border-primary/20 hover:shadow-md transition-all rounded-xl p-3 gap-6 group">
                                        <div className="w-14 h-14 bg-[#f8fafc] rounded-lg flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-sm border border-muted/20">
                                            {product.imageUrl ? (
                                                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                            ) : (
                                                <Package className="h-7 w-7 text-muted-foreground/20" />
                                            )}
                                        </div>
                                        
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-[14px] font-black text-primary truncate uppercase tracking-tight group-hover:text-accent transition-colors">
                                                {product.name}
                                            </h3>
                                            <p className="text-[10px] font-bold text-muted-foreground mt-1 uppercase tracking-widest bg-muted/40 w-fit px-2 rounded">
                                                SKU: {product.sku}
                                            </p>
                                        </div>

                                        <div className="hidden md:flex px-6 border-x border-[#f1f5f9] flex-col justify-center min-w-[160px]">
                                            <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                                                <Warehouse className="h-3 w-3" /> BODEGA
                                            </span>
                                            <span className="font-black text-primary uppercase text-[11px] mt-1 truncate">
                                                {product.locations[0]?.warehouse || 'ALMACÉN GRAL'}
                                            </span>
                                        </div>

                                        <div className="flex items-baseline gap-1 min-w-[90px] justify-end">
                                            <span className={cn("text-xl font-black", isOutOfStock ? "text-red-500" : "text-primary")}>{total}</span>
                                            <span className="text-[10px] font-black text-primary lowercase">{unit}</span>
                                        </div>

                                        <div className="shrink-0 min-w-[40px] flex justify-end">
                                            {isOutOfStock ? (
                                                <XCircle className="h-5 w-5 text-red-500" />
                                            ) : isLow ? (
                                                <AlertTriangle className="h-5 w-5 text-orange-500" />
                                            ) : (
                                                <CheckCircle2 className="h-5 w-5 text-green-500" />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                            
                            {filteredProducts.length === 0 && (
                                <div className="py-24 text-center opacity-30">
                                    <Package className="h-16 w-16 mx-auto mb-4" />
                                    <p className="font-black uppercase tracking-[0.2em]">Sin resultados</p>
                                </div>
                            )}
                        </div>
                        <ScrollBar orientation="vertical" className="bg-muted/10 right-1" />
                    </ScrollArea>
                </CardContent>
            </Card>

            <Dialog open={isAlertsOpen} onOpenChange={setIsAlertsOpen}>
                <DialogContent className="max-w-xl p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
                    <DialogHeader className={cn("p-4", alertFilter === 'none' ? "bg-red-50" : alertFilter === 'low' ? "bg-orange-50" : "bg-primary/5")}>
                        <div className="flex items-center gap-3">
                            {alertFilter === 'none' ? <XCircle className="h-6 w-6 text-red-600" /> : <AlertTriangle className="h-6 w-6 text-orange-600" />}
                            <h2 className={cn("text-lg font-black uppercase tracking-tight", alertFilter === 'none' ? "text-red-600" : "text-orange-600")}>
                                {alertFilter === 'none' ? 'Artículos sin stock' : 'Artículos con stock bajo'}
                            </h2>
                        </div>
                    </DialogHeader>
                    <div className="p-4 bg-white max-h-[60vh] overflow-y-auto">
                        <div className="space-y-2">
                            {(alertFilter === 'none' ? outOfStockProducts : lowStockProducts).map(product => {
                                const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                                return (
                                    <div key={product.id} className="flex items-center justify-between p-3 border rounded-xl bg-muted/10">
                                        <div>
                                            <p className="font-black text-[13px] text-primary">{product.name}</p>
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
