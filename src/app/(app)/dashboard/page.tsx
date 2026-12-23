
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
import { PieChart, Pie, Cell, ResponsiveContainer, Text } from 'recharts';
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
        <div className="space-y-8 max-w-[1400px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-1.5 h-8 bg-primary rounded-full" />
                    <h1 className="text-3xl font-black text-[#1a1f36] tracking-tight">Tablero de almacén</h1>
                </div>
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-muted">
                    <div className="h-2.5 w-2.5 rounded-full bg-[#22c55e] animate-pulse" />
                    <span className="text-xs font-bold text-[#1a1f36]">Sincronizado en tiempo real</span>
                </div>
            </div>

            {/* Top Grid: Disponibilidad & Atención prioritaria */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Disponibilidad Chart */}
                <Card className="lg:col-span-2 border-none shadow-sm overflow-hidden">
                    <CardHeader className="pb-0 pt-6 px-8">
                        <div className="flex items-center gap-2">
                            <div className="w-1 h-5 bg-primary rounded-full" />
                            <CardTitle className="text-xl font-bold text-[#1a1f36]">Disponibilidad</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-8 flex flex-col md:flex-row items-center gap-8">
                        <div className="relative h-64 w-64 shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={75}
                                        outerRadius={100}
                                        paddingAngle={0}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-5xl font-black text-[#1a1f36] leading-none">{products.length}</span>
                                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mt-1">Productos totales</span>
                            </div>
                        </div>
                        <div className="space-y-6 flex-1">
                            <div className="flex items-start gap-4">
                                <div className="h-4 w-4 rounded bg-[#f59e0b] mt-1" />
                                <div>
                                    <div className="text-lg font-black text-[#1a1f36]">{lowStockCount} artículos con poco stock</div>
                                    <div className="text-sm font-bold text-muted-foreground">≈ {Math.round((lowStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="h-4 w-4 rounded bg-[#3b82f6] mt-1" />
                                <div>
                                    <div className="text-lg font-black text-[#1a1f36]">{sufficientStockCount} artículos con stock suficiente</div>
                                    <div className="text-sm font-bold text-muted-foreground">≈ {Math.round((sufficientStockCount/products.length)*100 || 0)}%</div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Atención prioritaria */}
                <Card className="border-none shadow-sm overflow-hidden">
                    <CardHeader className="pb-4 pt-6 px-8">
                        <div className="flex items-center gap-2">
                            <div className="w-1 h-5 bg-primary rounded-full" />
                            <CardTitle className="text-xl font-bold text-[#1a1f36]">Atención prioritaria</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="bg-[#fef2f2] p-5 rounded-2xl flex items-center justify-between group border border-primary/5">
                            <div className="flex items-center gap-4">
                                <div className="bg-white p-3 rounded-xl shadow-sm">
                                    <Box className="h-6 w-6 text-[#f59e0b]" />
                                </div>
                                <div className="max-w-[120px]">
                                    <div className="text-sm font-black text-[#1a1f36] leading-tight">{lowStockCount} artículos con poco stock</div>
                                </div>
                            </div>
                            <Button variant="default" size="sm" className="bg-primary hover:bg-primary/90 rounded-lg h-9 px-4 font-bold text-xs" asChild>
                                <Link href="/alerts">Revisar <ChevronRight className="ml-1 h-4 w-4" /></Link>
                            </Button>
                        </div>
                        <div className="bg-[#fff7ed] p-5 rounded-2xl flex items-center justify-between group border border-orange-100">
                            <div className="flex items-center gap-4">
                                <div className="bg-white p-3 rounded-xl shadow-sm">
                                    <AlertTriangle className="h-6 w-6 text-primary" />
                                </div>
                                <div className="max-w-[120px]">
                                    <div className="text-sm font-black text-[#1a1f36] leading-tight">32 alertas activas</div>
                                </div>
                            </div>
                            <Button variant="default" size="sm" className="bg-primary hover:bg-primary/90 rounded-lg h-9 px-4 font-bold text-xs" asChild>
                                <Link href="/alerts">Revisar <ChevronRight className="ml-1 h-4 w-4" /></Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Consulta de existencias */}
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-1.5 h-8 bg-primary rounded-full" />
                        <h2 className="text-2xl font-black text-[#1a1f36]">Consulta de existencias</h2>
                    </div>
                </div>

                <Card className="border-none shadow-sm overflow-hidden bg-white">
                    <div className="p-6 border-b flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="relative w-full md:w-[400px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Buscar por producto o SKU" 
                                className="pl-11 h-12 bg-[#f8fafc] border-muted rounded-xl"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <Button variant="outline" className="flex-1 md:flex-none border-[#2d9d5c]/30 text-[#2d9d5c] hover:bg-[#e7f5ed] font-bold gap-2 h-11 px-6 rounded-xl">
                                <FileSpreadsheet className="h-4 w-4" />
                                Exportar Excel
                            </Button>
                            <Button variant="outline" className="flex-1 md:flex-none border-primary/30 text-primary hover:bg-[#fde7ec] font-bold gap-2 h-11 px-6 rounded-xl">
                                <FileText className="h-4 w-4" />
                                Exportar PDF
                            </Button>
                        </div>
                    </div>
                    <CardContent className="p-6 space-y-4">
                        {filteredProducts.map((product) => {
                            const total = product.locations.reduce((s, l) => s + l.quantity, 0);
                            const isLow = total <= (product.minStockThreshold || 10);
                            const unit = product.locations[0]?.unit || 'piezas';
                            
                            return (
                                <div key={product.id} className="flex flex-col md:flex-row items-center bg-white border border-muted hover:border-primary/20 hover:shadow-md transition-all rounded-2xl p-5 gap-6">
                                    <div className="w-20 h-16 bg-[#f8fafc] rounded-xl border flex items-center justify-center p-2 shrink-0">
                                        {product.imageUrl ? (
                                            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                        ) : (
                                            <Package className="h-8 w-8 text-muted-foreground/30" />
                                        )}
                                    </div>
                                    
                                    <div className="flex-1 min-w-0 text-center md:text-left">
                                        <h3 className="text-xl font-black text-[#1a1f36] truncate">{product.name}</h3>
                                        <p className="text-sm font-bold text-muted-foreground mt-0.5 uppercase tracking-wide">SKU: {product.sku}</p>
                                    </div>

                                    <div className="flex flex-col items-center md:items-start px-8 border-x border-muted hidden md:flex">
                                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Bodega</span>
                                        <span className="font-bold text-[#1a1f36] uppercase text-sm">{product.locations[0]?.warehouse || 'Oficina 1'}</span>
                                    </div>

                                    <div className="flex items-center gap-2 px-4 shrink-0">
                                        <span className="text-3xl font-black text-[#1a1f36]">{total}</span>
                                        <span className="text-lg font-bold text-[#1a1f36] lowercase">{unit}</span>
                                    </div>

                                    <div className="shrink-0">
                                        <Badge className={cn(
                                            "px-5 py-2 rounded-full font-bold text-sm gap-2 border-none shadow-sm",
                                            isLow ? "bg-red-100 text-red-700" : "bg-[#e7f5ed] text-[#2d9d5c]"
                                        )}>
                                            <CheckCircle2 className={cn("h-4 w-4", isLow ? "text-red-600" : "text-[#2d9d5c]")} />
                                            {isLow ? 'Stock bajo' : 'En stock'}
                                        </Badge>
                                    </div>
                                </div>
                            );
                        })}

                        {filteredProducts.length === 0 && (
                            <div className="py-20 text-center space-y-3 opacity-50">
                                <Search className="h-12 w-12 mx-auto text-muted-foreground" />
                                <p className="font-bold text-lg">No se encontraron productos coincidentes</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
