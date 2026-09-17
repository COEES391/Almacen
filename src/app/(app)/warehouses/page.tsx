
'use client';

import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Product } from "@/lib/definitions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Warehouse, Package, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WarehousesPage() {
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

    // Agrupar datos por bodega
    const warehouseData = products?.reduce((acc, product) => {
        product.locations.forEach(loc => {
            if (!acc[loc.warehouse]) {
                acc[loc.warehouse] = {
                    name: loc.warehouse,
                    productCount: 0,
                    totalItems: 0,
                    units: new Set<string>()
                };
            }
            acc[loc.warehouse].productCount += 1;
            acc[loc.warehouse].totalItems += loc.quantity;
            acc[loc.warehouse].units.add(loc.unit);
        });
        return acc;
    }, {} as Record<string, { name: string, productCount: number, totalItems: number, units: Set<string> }>) || {};

    const warehouses = Object.values(warehouseData).sort((a, b) => a.name.localeCompare(b.name));

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="text-3xl font-headline tracking-tight text-primary">Control de Bodegas</h1>
                <p className="text-muted-foreground">Resumen global de existencias distribuidas por ubicación.</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {warehouses.map((wh) => (
                    <Card key={wh.name} className="overflow-hidden border-none shadow-md hover:shadow-lg transition-shadow">
                        <CardHeader className="bg-primary/5 pb-4">
                            <CardTitle className="flex items-center gap-2 text-xl text-primary uppercase font-headline">
                                <Warehouse className="h-5 w-5" />
                                {wh.name}
                            </CardTitle>
                            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Estatus Operativo
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-black uppercase text-muted-foreground">Variedad</span>
                                    <span className="text-2xl font-black text-foreground">{wh.productCount}</span>
                                    <span className="text-[10px] text-muted-foreground">Productos distintos</span>
                                </div>
                                <div className="flex flex-col text-right">
                                    <span className="text-[10px] font-black uppercase text-muted-foreground">Volumen Total</span>
                                    <span className="text-2xl font-black text-primary">{wh.totalItems}</span>
                                    <span className="text-[10px] text-muted-foreground">Artículos en stock</span>
                                </div>
                            </div>
                            
                            <div className="pt-2">
                                <span className="text-[10px] font-black uppercase text-muted-foreground block mb-2">Unidades Manejadas</span>
                                <div className="flex flex-wrap gap-1">
                                    {Array.from(wh.units).map(unit => (
                                        <Badge key={unit} variant="secondary" className="text-[9px] bg-primary/10 text-primary border-none">
                                            {unit.toUpperCase()}
                                        </Badge>
                                    ))}
                                </div>
                            </div>

                            <Button variant="outline" size="sm" className="w-full mt-4 group" asChild>
                                <Link href={`/products?warehouse=${encodeURIComponent(wh.name)}`}>
                                    Ver Inventario Detallado
                                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                ))}

                {warehouses.length === 0 && (
                    <Card className="col-span-full py-12 border-dashed">
                        <CardContent className="flex flex-col items-center justify-center text-center gap-2 opacity-50">
                            <Warehouse className="h-12 w-12 text-muted-foreground" />
                            <p className="font-bold">No hay bodegas registradas</p>
                            <p className="text-sm">Agregue ubicaciones en el formulario de nuevos productos.</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
