
'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { CheckCircle2, AlertTriangle, Loader2, MoreHorizontal } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
    const db = useFirestore();

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: productsData, isLoading } = useCollection<Product>(productsQuery);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const products = productsData || [];
    
    const selectedProduct = useMemo(() => {
        if (selectedId) return products.find(p => p.id === selectedId) || products[0];
        return products[0];
    }, [selectedId, products]);

    const lowStockProducts = products.filter(p => {
        const totalStock = p.locations.reduce((sum, l) => sum + l.quantity, 0);
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold;
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full overflow-hidden">
            <div className="flex-1 flex overflow-hidden">
                {/* Left Column: Product List */}
                <div className="w-[400px] border-r bg-white flex flex-col">
                    <div className="p-6 border-b">
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-7 bg-[#0052cc] rounded-full" />
                            <h2 className="text-2xl font-black tracking-tight text-[#1a1f36]">Inventario actual</h2>
                        </div>
                    </div>
                    <ScrollArea className="flex-1">
                        <div className="p-4 space-y-2">
                            {products.map((product) => {
                                const total = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                                const isSelected = selectedProduct?.id === product.id;
                                return (
                                    <div 
                                        key={product.id}
                                        onClick={() => setSelectedId(product.id)}
                                        className={cn(
                                            "flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all border-2",
                                            isSelected 
                                                ? "border-[#0052cc] bg-[#f0f4f8] shadow-sm" 
                                                : "border-transparent hover:bg-muted/50"
                                        )}
                                    >
                                        <div className="h-14 w-16 bg-white rounded-lg border flex items-center justify-center overflow-hidden p-1 shadow-sm shrink-0">
                                            {product.imageUrl ? (
                                                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                                            ) : (
                                                <div className="text-xs font-bold text-muted-foreground">{product.name.charAt(0)}</div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start">
                                                <h3 className="font-black text-[#1a1f36] truncate leading-tight">{product.name}</h3>
                                                <span className="font-bold text-[#1a1f36] ml-2 shrink-0">{total} piezas</span>
                                            </div>
                                            <p className="text-xs font-medium text-muted-foreground mt-1 uppercase tracking-wider">{product.sku}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </div>

                {/* Right Column: Product Detail */}
                <div className="flex-1 bg-[#e1f0ff]/50 flex flex-col">
                    {selectedProduct ? (
                        <>
                            <div className="flex-1 p-12 flex flex-col">
                                <div className="flex flex-col lg:flex-row gap-12 items-center justify-center flex-1">
                                    <div className="flex-1 max-w-xl aspect-square bg-white rounded-2xl shadow-xl border overflow-hidden p-8 flex items-center justify-center group">
                                        <img 
                                            src={selectedProduct.imageUrl || 'https://placehold.co/600x600'} 
                                            alt={selectedProduct.name} 
                                            className="w-full h-full object-contain transition-transform group-hover:scale-105"
                                        />
                                    </div>
                                    <div className="w-full lg:w-auto space-y-6">
                                        <div className="w-1.5 h-24 bg-[#0052cc] rounded-full hidden lg:block absolute" style={{marginLeft: '-3rem'}} />
                                        <div className="space-y-1">
                                            <h1 className="text-5xl font-black text-[#1a1f36] tracking-tight">{selectedProduct.name}</h1>
                                            <p className="text-2xl font-bold text-muted-foreground uppercase tracking-widest">SKU: {selectedProduct.sku}</p>
                                        </div>
                                        <div className="text-7xl font-black text-[#1a1f36] flex items-baseline gap-4">
                                            {selectedProduct.locations.reduce((s, l) => s + l.quantity, 0)}
                                            <span className="text-3xl font-bold text-[#1a1f36] lowercase">piezas</span>
                                        </div>
                                        <Badge className="bg-[#28a745] text-white px-6 py-2 rounded-full font-black text-xl flex items-center gap-3 w-fit shadow-md">
                                            <CheckCircle2 className="h-6 w-6" />
                                            En stock
                                        </Badge>
                                    </div>
                                </div>

                                <div className="mt-auto grid grid-cols-3 gap-1 bg-white rounded-xl border overflow-hidden shadow-sm">
                                    <div className="p-6 flex flex-col gap-1 border-r">
                                        <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">Proveedor</span>
                                        <span className="text-2xl font-black text-[#1a1f36] uppercase">{selectedProduct.supplier}</span>
                                    </div>
                                    <div className="p-6 flex flex-col gap-1">
                                        <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">Almacén</span>
                                        <span className="text-2xl font-black text-[#1a1f36] uppercase">
                                            {selectedProduct.locations[0]?.warehouse || 'OFICINA 1'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-end p-6">
                                        <Button variant="ghost" size="icon" className="h-12 w-12 text-[#1a1f36] hover:bg-[#f0f4f8]">
                                            <MoreHorizontal className="h-8 w-8" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-muted-foreground font-bold">
                            Seleccione un producto para ver los detalles
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Status Bar */}
            <div className="h-12 bg-[#1a1f36] flex items-center justify-between px-6 text-white text-sm font-bold">
                <div className="flex items-center gap-6">
                    <span>{products.length} productos</span>
                    <span className="opacity-50">•</span>
                    <span>{lowStockProducts.length} con poco stock</span>
                    <span className="opacity-50">•</span>
                    <span className="text-[#ff9800]">32 alertas activas</span>
                </div>
                <div className="flex items-center gap-4">
                    <div className="h-4 w-px bg-white/20" />
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#28a745]" />
                        <span>Sincronizado</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
