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
        <div className="space-y-6 max-w-[1200px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h1 className="section-title text-2xl">Tablero de almacén</h1>
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full shadow-sm border border-muted">
                    <div className="h-2 w-2 rounded-full bg-[#22c55e] animate-pulse" />
                    <span className="text-[11px] font-bold text-[#1a1f36]">Sincronizado en tiempo real</span>
                </div>
            </div>

            {/* Top Grid: Disponibilidad & Atención prioritaria */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Disponibilidad Chart */}
                <Card className="lg:col-span-2 border-none shadow-sm">
                    <CardHeader className="pb-0 pt-6">
                        <CardTitle className="section-title text-lg">Disponibilidad</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0 flex flex-col md:flex-row items-center gap-12 py-8">
                        <div className="relative h-48 w-48 shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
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
                                <span className="text-3xl font-black text-[#1a1f36]">{products.length}</span>
                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest text-center">Productos totales</span>
                            </div>
                        </div>
                        <div className="space-y-6 flex-1">
                            <div className="flex items-start gap-4">
                                <div className="h-4 w-4 rounded bg-[#f59e0b] mt-1 shrink-0" />
                                <div>
                                    <div className="text-sm font-bold text-[#1a1f36]">{lowStockCount} artículos con poco stock</div>
                                    <div className="text-[11px] font-bold text-muted-foreground">≈ {Math.round((lowStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="h-4 w-4 rounded bg-[#3b82f6] mt-1 shrink-0" />
                                <div>
                                    <div className="text-sm font-bold text-[#1a1f36]">{sufficientStockCount} artículos con stock suficiente</div>
                                    <div className="text-[11px] font-bold text-muted-foreground">≈ {Math.round((sufficientStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Atención prioritaria */}
                <Card className="border-none shadow-sm">
                    <CardHeader className="pb-4 pt-6">
                        <CardTitle className="section-title text-lg">Atención prioritaria</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                        <div className="bg-[#fde7ec] p-4 rounded-xl flex items-center justify-between border border-primary/5">
                            <div className="flex items-center gap-3">
                                <div className="bg-white p-2 rounded-lg shadow-sm">
                                    <Box className="h-5 w-5 text-[#f59e0b]" />
                                </div>
                                <div className="max-w-[100px]">
                                    <div className="text-[11px] font-bold text-[#1a1f36] leading-tight">{lowStockCount} artículos con poco stock</div>
                                </div>
                            </div>
                            <Button variant="default" size="sm" className="bg-primary hover:bg-primary/90 rounded-lg h-7 px-3 font-bold text-[10px]" asChild>
                                <Link href="/alerts">Revisar <ChevronRight className="ml-1 h-3 w-3" /></Link>
                            </Button>
                        </div>
                        <div className="bg-[#fff7ed] p-4 rounded-xl flex items-center justify-between border border-orange-100">
                            <div className="flex items-center gap-3">
                                <div className="bg-white p-2 rounded-lg shadow-sm">
                                    <AlertTriangle className="h-5 w-5 text-primary" />
                                </div>
                                <div className="max-w-[100px]">
                                    <div className="text-[11px] font-bold text-[#1a1f36] leading-tight">32 alertas activas</div>
                                </div>
                            </div>
                            <Button variant="default" size="sm" className="bg-primary hover:bg-primary/90 rounded-lg h-7 px-3 font-bold text-[10px]" asChild>
                                <Link href="/alerts">Revisar <ChevronRight className="ml-1 h-3 w-3" /></Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Consulta de existencias */}
            <div className="space-y-4">
                <h2 className="section-title text-xl">Consulta de existencias</h2>

                <Card className="border-none shadow-sm overflow-hidden bg-white">
                    <div className="p-4 border-b flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="relative w-full md:w-[350px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar por producto o SKU" 
                                className="pl-11 h-10 bg-[#f8fafc] border-muted rounded-full text-xs"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <Button variant="outline" className="flex-1 md:flex-none border-[#2d9d5c]/30 text-[#2d9d5c] hover:bg-[#e7f5ed] font-bold gap-2 h-9 px-4 rounded-lg text-xs">
                                <FileSpreadsheet className="h-4 w-4" />
                                Exportar Excel
                            </Button>
                            <Button variant="outline" className="flex-1 md:flex-none border-primary/30 text-primary hover:bg-[#fde7ec] font-bold gap-2 h-9 px-4 rounded-lg text-xs">
                                <FileText className="h-4 w-4" />
                                Exportar PDF
                            </Button>
                        </div>
                    </div>
                    <CardContent className="p-4 space-y-3">
                        {filteredProducts.map((product) => {
                            const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                            const isLow = total <= (product.minStockThreshold || 10);
                            const unit = product.locations[0]?.unit || 'piezas';
                            
                            return (
                                <div key={product.id} className="flex flex-col md:flex-row items-center bg-white border border-muted hover:border-primary/20 hover:shadow-sm transition-all rounded-xl p-3 gap-4">
                                    <div className="w-16 h-12 bg-[#f8fafc] rounded-lg border flex items-center justify-center p-1.5 shrink-0">
                                        {product.imageUrl ? (
                                            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                        ) : (
                                            <Package className="h-6 w-6 text-muted-foreground/30" />
                                        )}
                                    </div>
                                    
                                    <div className="flex-1 min-w-0 text-center md:text-left">
                                        <h3 className="text-sm font-bold text-[#1a1f36] truncate">{product.name}</h3>
                                        <p className="text-[10px] font-bold text-muted-foreground mt-0.5 uppercase tracking-wide">SKU: {product.sku}</p>
                                    </div>

                                    <div className="flex flex-col items-center md:items-start px-6 border-x border-muted hidden md:flex">
                                        <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Bodega</span>
                                        <span className="font-bold text-[#1a1f36] uppercase text-[11px]">{product.locations[0]?.warehouse || 'Principal'}</span>
                                    </div>

                                    <div className="flex items-center gap-1.5 px-4 shrink-0">
                                        <span className="text-xl font-black text-[#1a1f36]">{total}</span>
                                        <span className="text-xs font-bold text-[#1a1f36] lowercase">{unit}</span>
                                    </div>

                                    <div className="shrink-0">
                                        <Badge className={cn(
                                            "px-3 py-1 rounded-full font-bold text-[10px] gap-1.5 border-none shadow-sm",
                                            isLow ? "bg-red-100 text-red-700" : "bg-[#e7f5ed] text-[#2d9d5c]"
                                        )}>
                                            <CheckCircle2 className={cn("h-3.5 w-3.5", isLow ? "text-red-600" : "text-[#2d9d5c]")} />
                                            {isLow ? 'Stock bajo' : 'En stock'}
                                        </Badge>
                                    </div>
                                </div>
                            );
                        })}

                        {filteredProducts.length === 0 && (
                            <div className="py-12 text-center space-y-2 opacity-50">
                                <Search className="h-10 w-10 mx-auto text-muted-foreground" />
                                <p className="font-bold text-sm">No se encontraron productos coincidentes</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}