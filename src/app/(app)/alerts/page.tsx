
'use client';

import { AlertConfigForm } from "@/components/alerts/alert-config-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Product } from "@/lib/definitions";
import { Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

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

    // Calculamos alertas basadas en el stock total vs umbral mínimo
    const activeAlerts = products?.filter(p => {
        const totalStock = p.locations?.reduce((sum, l) => sum + l.quantity, 0) || 0;
        // Si no hay umbral definido, usamos 10 por defecto para la alerta
        const threshold = p.minStockThreshold !== undefined ? p.minStockThreshold : 10;
        return totalStock <= threshold;
    }) || [];

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <Card className="h-fit">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline flex items-center gap-2">
                        <AlertTriangle className="h-6 w-6 text-amber-500" />
                        Alertas Activas ({activeAlerts.length})
                    </CardTitle>
                    <CardDescription>
                        Productos cuyo stock total está por debajo del umbral mínimo configurado.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {activeAlerts.length > 0 ? (
                        activeAlerts.map(alert => {
                            const totalStock = alert.locations.reduce((sum, l) => sum + l.quantity, 0);
                            return (
                                <div key={alert.id} className="flex items-center justify-between p-3 border rounded-lg bg-destructive/5 border-destructive/20">
                                    <div>
                                        <p className="font-bold text-sm">{alert.name}</p>
                                        <p className="text-xs text-muted-foreground">SKU: {alert.sku}</p>
                                    </div>
                                    <div className="text-right">
                                        <Badge variant="destructive" className="mb-1">
                                            {totalStock} unidades
                                        </Badge>
                                        <p className="text-[10px] text-muted-foreground uppercase font-bold">
                                            Mínimo: {alert.minStockThreshold ?? 10}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center gap-2 opacity-50">
                            <CheckCircle2 className="h-10 w-10 text-green-500" />
                            <p className="text-sm font-medium">Todos los productos están por encima de sus umbrales mínimos.</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Configurar Umbrales</CardTitle>
                    <CardDescription>
                        Defina los niveles mínimos para cada producto utilizando sugerencias de IA.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AlertConfigForm products={products || []} />
                </CardContent>
            </Card>
        </div>
    );
}
