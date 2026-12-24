
'use client';

import { useState } from 'react';
import { StockOutForm } from "@/components/stock-out/stock-out-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import type { Product, StockLog } from "@/lib/definitions";
import { Loader2, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StockLogDialog } from "@/components/stock/stock-log-dialog";

export default function StockOutPage() {
    const db = useFirestore();
    const [isBitacoraOpen, setIsBitacoraOpen] = useState(false);
    
    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const logsQueryForSequence = useMemoFirebase(() => {
        if (!db) return null;
        return query(collection(db, 'stock_logs'), orderBy('date', 'desc'), limit(50));
    }, [db]);

    const { data: products, isLoading: productsLoading } = useCollection<Product>(productsQuery);
    const { data: logs, isLoading: logsLoading } = useCollection<StockLog>(logsQueryForSequence);

    if (productsLoading || logsLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="w-full max-w-3xl flex justify-end">
                <Button 
                    variant="outline" 
                    size="sm"
                    className="gap-2 border-primary/20 hover:bg-primary/5 h-8 text-xs font-bold"
                    onClick={() => setIsBitacoraOpen(true)}
                >
                    <History className="h-4 w-4 text-primary" />
                    Ver Bitácora de Hoy
                </Button>
            </div>

            <Card className="w-full max-w-3xl shadow-lg border-none">
                <CardHeader className="py-4 px-6">
                    <CardTitle className="text-xl font-headline text-[#6a1b31] uppercase">Registrar salida de stock</CardTitle>
                    <CardDescription className="text-[11px]">Sincronización instantánea con la nube para el control de inventarios.</CardDescription>
                </CardHeader>
                <CardContent className="px-6 pb-6 pt-0">
                    <StockOutForm products={products || []} logs={logs || []} />
                </CardContent>
            </Card>

            <StockLogDialog 
                open={isBitacoraOpen} 
                onOpenChange={setIsBitacoraOpen} 
                typeFilter="out" 
            />
        </div>
    );
}
