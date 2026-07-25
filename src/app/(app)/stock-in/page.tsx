
'use client';

import { useState } from 'react';
import { StockInForm } from "@/components/stock-in/stock-in-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Product } from "@/lib/definitions";
import { Loader2, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StockLogDialog } from "@/components/stock/stock-log-dialog";

export default function StockInPage() {
    const db = useFirestore();
    const [isBitacoraOpen, setIsBitacoraOpen] = useState(false);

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
        <div className="flex flex-col items-center gap-6">
            <div className="w-full max-w-2xl flex justify-end">
                <Button 
                    variant="outline" 
                    className="gap-2 border-primary/20 hover:bg-primary/5"
                    onClick={() => setIsBitacoraOpen(true)}
                >
                    <History className="h-4 w-4 text-primary" />
                    Ver Bitácora de Hoy
                </Button>
            </div>
            
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Registrar stock entrante</CardTitle>
                    <CardDescription>Añada las nuevas llegadas de inventario al sistema. Los cambios se sincronizarán en tiempo real con la nube.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockInForm products={products || []}/>
                </CardContent>
            </Card>

            <StockLogDialog 
                open={isBitacoraOpen} 
                onOpenChange={setIsBitacoraOpen} 
                typeFilter="in" 
            />
        </div>
    );
}
