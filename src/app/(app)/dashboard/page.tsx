'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader2, Package, AlertTriangle, FileSpreadsheet, FileText, CheckCircle2, ChevronRight, Search, Box } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import Link from 'next/link';

export default function DashboardPage() {
    const db = useFirestore();
    const [searchTerm, setSearchTerm] = useState('');

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsData, isLoading } = useCollection<Product>(productsQuery);
    const products = productsData || [];

    const lowStockProducts = products.filter(p => {
        const total = p.locations.reduce((s, l) => s + l.quantity, 0);
        return total <= (p.minStockThreshold || 10);
    });

    const lowStockCount = lowStockProducts.length;
    const sufficientStockCount = products.length - lowStockCount;

    const filteredProducts = useMemo(() => {
        if (!searchTerm) return products;
        const term = searchTerm.toLowerCase();
        return products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.sku.toLowerCase().includes(term)
        );
    }, [products, searchTerm]);

    const chartData = [
        { name: 'Poco stock', value: lowStockCount, color: '#f59e0b' },
        { name: 'Suficiente', value: sufficientStockCount, color: '#3b82f6' },
    ];

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-4 max-w-[1200px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h1 className="section-title text-xl">Tablero de almacén</h1>
                <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-full shadow-sm border border-muted">
                    <div className="h-1.5 w-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                    <span className="text-[10px] font-bold text-[#1a1f36]">Sincronizado en tiempo real</span>
                </div>
            </div>

            {/* Top Grid: Disponibilidad & Atención prioritaria */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Disponibilidad Chart */}
                <Card className="lg:col-span-2 border-none shadow-sm rounded-xl overflow-hidden">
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
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <div className="h-3 w-3 rounded-sm bg-[#f59e0b] mt-0.5" />
                                <div>
                                    <div className="text-[11px] font-bold text-[#1a1f36]">{lowStockCount} artículos con poco stock</div>
                                    <div className="text-[9px] font-bold text-muted-foreground">≈ {Math.round((lowStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="h-3 w-3 rounded-sm bg-[#3b82f6] mt-0.5" />
                                <div>
                                    <div className="text-[11px] font-bold text-[#1a1f36]">{sufficientStockCount} artículos con stock suficiente</div>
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
                    <CardContent className="px-5 pb-4 space-y-2">
                        <div className="bg-[#fde7ec] p-2.5 rounded-lg flex items-center justify-between border border-primary/5">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1.5 rounded-md shadow-sm">
                                    <Box className="h-3.5 w-3.5 text-[#f59e0b]" />
                                </div>
                                <div className="text-[9px] font-bold text-[#1a1f36] leading-tight w-24">
                                    {lowStockCount} artículos con poco stock
                                </div>
                            </div>
                            <Button size="sm" className="bg-primary hover:bg-primary/90 rounded-full h-6 px-2.5 font-bold text-[8px]" asChild>
                                <Link href="/alerts">Revisar <ChevronRight className="ml-0.5 h-2 w-2" /></Link>
                            </Button>
                        </div>
                        <div className="bg-[#fff7ed] p-2.5 rounded-lg flex items-center justify-between border border-orange-100">
                            <div className="flex items-center gap-2">
                                <div className="bg-white p-1.5 rounded-md shadow-sm">
                                    <AlertTriangle className="h-3.5 w-3.5 text-primary" />
                                </div>
                                <div className="text-[9px] font-bold text-[#1a1f36] leading-tight w-24">
                                    32 alertas activas
                                </div>
                            </div>
                            <Button size="sm" className="bg-primary hover:bg-primary/90 rounded-full h-6 px-2.5 font-bold text-[8px]" asChild>
                                <Link href="/alerts">Revisar <ChevronRight className="ml-0.5 h-2 w-2" /></Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Consulta de existencias */}
            <div className="space-y-3">
                <h2 className="section-title text-sm">Consulta de existencias</h2>

                <Card className="border-none shadow-sm rounded-xl overflow-hidden bg-white">
                    <div className="p-3 border-b flex items-center justify-between gap-4 bg-white/50">
                        <div className="relative w-full max-w-[300px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar por producto o SKU" 
                                className="pl-9 h-8 bg-[#f8fafc] border-primary/20 focus:border-primary rounded-full text-[10px]"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" className="border-green-600/30 text-green-700 hover:bg-green-50 font-bold gap-1.5 h-7 px-3 rounded-lg text-[9px]">
                                <FileSpreadsheet className="h-3 w-3" />
                                Exportar Excel
                            </Button>
                            <Button variant="outline" className="border-primary/30 text-primary hover:bg-[#fde7ec] font-bold gap-1.5 h-7 px-3 rounded-lg text-[9px]">
                                <FileText className="h-3 w-3" />
                                Exportar PDF
                            </Button>
                        </div>
                    </div>
                    <CardContent className="p-3 space-y-2">
                        {filteredProducts.map((product) => {
                            const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                            const isLow = total <= (product.minStockThreshold || 10);
                            const unit = product.locations[0]?.unit || 'piezas';
                            
                            return (
                                <div key={product.id} className="flex items-center bg-white border border-[#f1f5f9] hover:border-primary/10 hover:shadow-sm transition-all rounded-lg p-2 gap-3 group">
                                    <div className="w-10 h-10 bg-[#f8fafc] rounded-md border flex items-center justify-center p-1 shrink-0 overflow-hidden">
                                        {product.imageUrl ? (
                                            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                        ) : (
                                            <Package className="h-5 w-5 text-muted-foreground/20" />
                                        )}
                                    </div>
                                    
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-[11px] font-bold text-[#1a1f36] truncate leading-none">{product.name}</h3>
                                        <p className="text-[8px] font-bold text-muted-foreground mt-1 uppercase tracking-wide">SKU: {product.sku}</p>
                                    </div>

                                    <div className="px-4 border-x border-[#f1f5f9] flex flex-col justify-center h-8">
                                        <span className="text-[7px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Bodega</span>
                                        <span className="font-bold text-[#1a1f36] uppercase text-[9px] mt-0.5 truncate max-w-[80px]">
                                            {product.locations[0]?.warehouse || 'Oficina 1'}
                                        </span>
                                    </div>

                                    <div className="flex items-baseline gap-0.5 px-3 min-w-[60px] justify-end">
                                        <span className="text-sm font-black text-[#1a1f36]">{total}</span>
                                        <span className="text-[8px] font-bold text-[#1a1f36] lowercase">{unit}</span>
                                    </div>

                                    <div className="shrink-0">
                                        <Badge className={cn(
                                            "px-2 py-0.5 rounded-full font-bold text-[8px] gap-1 border-none shadow-none",
                                            isLow ? "bg-red-100 text-red-700" : "bg-[#e7f5ed] text-[#2d9d5c]"
                                        )}>
                                            <CheckCircle2 className={cn("h-2.5 w-2.5", isLow ? "text-red-600" : "text-[#2d9d5c]")} />
                                            {isLow ? 'Stock bajo' : 'En stock'}
                                        </Badge>
                                    </div>
                                </div>
                            );
                        })}

                        {filteredProducts.length === 0 && (
                            <div className="py-8 text-center space-y-1 opacity-50">
                                <Search className="h-6 w-6 mx-auto text-muted-foreground" />
                                <p className="font-bold text-[10px]">Sin resultados</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}