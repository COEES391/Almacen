
'use client';

import { StockInForm } from "@/components/stock-in/stock-in-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Product } from "@/lib/definitions";
import { Loader2 } from "lucide-react";

export default function StockInPage() {
    const db = useFirestore();
    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: products, isLoading } = useCollection<Product>(productsQuery);

    if (isLoading) {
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
                    <CardTitle className="text-2xl font-headline">Registrar stock entrante</CardTitle>
                    <CardDescription>Añada las nuevas llegadas de inventario al sistema. Los cambios se sincronizarán en tiempo real con la nube.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockInForm products={products || []}/>
                </CardContent>
            </Card>
        </div>
    );
}
