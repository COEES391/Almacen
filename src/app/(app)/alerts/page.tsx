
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
        <div className="grid gap-4 lg:grid-cols-5 h-[calc(100vh-6rem)] overflow-hidden">
            {/* Columna de Alertas - Más ancha para legibilidad */}
            <Card className="lg:col-span-3 h-full overflow-hidden border-none shadow-md rounded-2xl bg-white flex flex-col">
                <CardHeader className="py-3 px-5 border-b bg-primary/5 flex-none">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-black flex items-center gap-2 text-primary uppercase">
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                            Alertas Activas ({activeAlerts.length})
                        </CardTitle>
                        <Badge variant="destructive" className="bg-red-500 font-black text-[10px] px-2 py-0">
                            ACCIÓN REQUERIDA
                        </Badge>
                    </div>
                    <CardDescription className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight mt-1">
                        Productos con stock inferior al mínimo permitido.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0 flex-1 overflow-hidden">
                    <ScrollArea className="h-[calc(100vh-200px)] w-full">
                        <div className="p-4 space-y-2 pb-10">
                            {activeAlerts.length > 0 ? (
                                activeAlerts.map(alert => {
                                    const totalStock = alert.locations.reduce((sum, l) => sum + l.quantity, 0);
                                    const firstUnit = alert.locations[0]?.unit || 'unidades';
                                    return (
                                        <div key={alert.id} className="flex items-center justify-between p-2.5 border rounded-xl bg-destructive/5 border-destructive/10 hover:bg-destructive/10 transition-colors group">
                                            <div className="min-w-0 flex-1">
                                                <p className="font-black text-[11px] text-primary uppercase truncate leading-none mb-1">{alert.name}</p>
                                                <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">SKU: {alert.sku}</p>
                                            </div>
                                            <div className="text-right ml-4 shrink-0 flex flex-col items-end">
                                                <Badge variant="destructive" className="mb-0.5 font-black text-[10px] px-2 py-0 rounded-full h-5 flex items-center">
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
                                <div className="flex flex-col items-center justify-center py-20 text-center gap-3 opacity-50">
                                    <CheckCircle2 className="h-12 w-12 text-green-500" />
                                    <p className="text-xs font-black uppercase tracking-widest text-primary">Suministro Óptimo</p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>

            {/* Columna de Configuración - Más estrecha */}
            <Card className="lg:col-span-2 border-none shadow-md rounded-2xl bg-white h-fit overflow-hidden">
                <CardHeader className="py-3 px-5 border-b bg-muted/30">
                    <CardTitle className="text-xs font-black text-primary uppercase tracking-widest">Configuración de Umbral</CardTitle>
                </CardHeader>
                <CardContent className="p-5">
                    <AlertConfigForm products={products || []} />
                </CardContent>
            </Card>
        </div>
    );
}
