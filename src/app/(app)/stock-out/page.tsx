
'use client';

import { StockOutForm } from "@/components/stock-out/stock-out-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import type { Product, StockLog } from "@/lib/definitions";
import { Loader2 } from "lucide-react";

export default function StockOutPage() {
    const db = useFirestore();
    
    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const logsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return query(collection(db, 'stock_logs'), orderBy('date', 'desc'), limit(50));
    }, [db]);

    const { data: products, isLoading: productsLoading } = useCollection<Product>(productsQuery);
    const { data: logs, isLoading: logsLoading } = useCollection<StockLog>(logsQuery);

    if (productsLoading || logsLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Registrar salida de stock</CardTitle>
                    <CardDescription>Registre los artículos que se retiran del inventario. Se generará un registro histórico en la nube automáticamente.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockOutForm products={products || []} logs={logs || []} />
                </CardContent>
            </Card>
        </div>
    );
}
