
'use client';

import { AlertConfigForm } from "@/components/alerts/alert-config-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Product } from "@/lib/definitions";
import { Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function AlertsPage() {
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

    const activeAlerts = products?.filter(p => {
        const totalStock = p.locations?.reduce((sum, l) => sum + l.quantity, 0) || 0;
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold;
    }) || [];

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <Card className="h-fit overflow-hidden border-none shadow-md rounded-2xl bg-white">
                <CardHeader className="py-4 px-6 border-b bg-primary/5">
                    <CardTitle className="text-xl font-headline flex items-center gap-2 text-primary uppercase">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                        Alertas Activas ({activeAlerts.length})
                    </CardTitle>
                    <CardDescription className="text-[11px] font-medium">
                        Productos cuyo stock total está por debajo del umbral mínimo configurado.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <ScrollArea className="h-[600px] w-full">
                        <div className="p-6 space-y-3">
                            {activeAlerts.length > 0 ? (
                                activeAlerts.map(alert => {
                                    const totalStock = alert.locations.reduce((sum, l) => sum + l.quantity, 0);
                                    const firstUnit = alert.locations[0]?.unit || 'unidades';
                                    return (
                                        <div key={alert.id} className="flex items-center justify-between p-3 border rounded-xl bg-destructive/5 border-destructive/10 hover:bg-destructive/10 transition-colors">
                                            <div className="min-w-0 flex-1">
                                                <p className="font-black text-[12px] text-primary uppercase truncate">{alert.name}</p>
                                                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">SKU: {alert.sku}</p>
                                            </div>
                                            <div className="text-right ml-4 shrink-0">
                                                <Badge variant="destructive" className="mb-1 font-black text-[10px] px-2 py-0.5 rounded-full">
                                                    {totalStock} {firstUnit}
                                                </Badge>
                                                <p className="text-[8px] text-muted-foreground uppercase font-black tracking-tighter">
                                                    MÍNIMO: {alert.minStockThreshold ?? 10}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center gap-2 opacity-50">
                                    <CheckCircle2 className="h-10 w-10 text-green-500" />
                                    <p className="text-sm font-medium">Todos los productos están por encima de sus umbrales mínimos.</p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>

            <Card className="border-none shadow-md rounded-2xl bg-white h-fit">
                <CardContent className="pt-6">
                    <AlertConfigForm products={products || []} />
                </CardContent>
            </Card>
        </div>
    );
}
