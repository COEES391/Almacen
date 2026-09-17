
'use client';

import { useState, useMemo } from "react";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, doc } from "firebase/firestore";
import type { Product } from "@/lib/definitions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Warehouse, Package, ArrowRight, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { updateDocumentNonBlocking, addDocumentNonBlocking } from "@/firebase";

export default function WarehousesPage() {
    const db = useFirestore();
    const { toast } = useToast();

    // Estado para el sistema de intercambio/transferencia
    const [selectedProductId, setSelectedProductId] = useState("");
    const [sourceWarehouse, setSourceWarehouse] = useState("");
    const [targetWarehouse, setTargetWarehouse] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [unit, setUnit] = useState<'Pieza' | 'Caja' | 'Garrafa' | 'Cubeta' | 'Tambo'>('Pieza');
    const [isTransferring, setIsTransferring] = useState(false);

    const productsQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'inventory_items');
    }, [db]);

    const { data: products, isLoading } = useCollection<Product>(productsQuery);

    const selectedProduct = useMemo(() => {
        return products?.find(p => p.id === selectedProductId) || null;
    }, [selectedProductId, products]);

    // Al seleccionar producto, rellenar almacén origen con el que tenga más stock y su unidad
    const handleProductChange = (id: string) => {
        setSelectedProductId(id);
        const prod = products?.find(p => p.id === id);
        if (prod && prod.locations && prod.locations.length > 0) {
            const bestLoc = [...prod.locations].sort((a, b) => b.quantity - a.quantity)[0];
            setSourceWarehouse(bestLoc.warehouse);
            if (bestLoc.unit) {
                setUnit(bestLoc.unit);
            }
        } else {
            setSourceWarehouse("");
        }
    };

    // Obtener las bodegas disponibles en el origen para el producto seleccionado
    const availableSourceWarehouses = useMemo(() => {
        return selectedProduct?.locations || [];
    }, [selectedProduct]);

    // Todas las bodegas únicas registradas en el sistema para el destino
    const allRegisteredWarehouses = useMemo(() => {
        const warehouses = new Set<string>();
        products?.forEach(p => {
            p.locations?.forEach(loc => {
                if (loc.warehouse) warehouses.add(loc.warehouse);
            });
        });
        if (warehouses.size === 0) warehouses.add('Almacén Principal');
        return Array.from(warehouses).sort();
    }, [products]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    // Agrupar datos por bodega para los paneles informativos
    const warehouseData = products?.reduce((acc, product) => {
        product.locations?.forEach(loc => {
            if (!loc.warehouse) return;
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
            if (loc.unit) {
                acc[loc.warehouse].units.add(loc.unit);
            }
        });
        return acc;
    }, {} as Record<string, { name: string, productCount: number, totalItems: number, units: Set<string> }>) || {};

    const warehouses = Object.values(warehouseData).sort((a, b) => a.name.localeCompare(b.name));

    const handleTransfer = () => {
        if (!db || !selectedProduct || !sourceWarehouse || !targetWarehouse) {
            toast({ variant: "destructive", title: "Error", description: "Complete todos los campos de transferencia." });
            return;
        }

        if (sourceWarehouse === targetWarehouse) {
            toast({ variant: "destructive", title: "Movimiento Inválido", description: "El almacén de origen y destino no pueden ser el mismo." });
            return;
        }

        const sourceLoc = selectedProduct.locations.find(l => l.warehouse === sourceWarehouse);
        if (!sourceLoc || sourceLoc.quantity < quantity) {
            toast({
                variant: "destructive",
                title: "Stock Insuficiente",
                description: `Solo hay ${sourceLoc?.quantity || 0} disponibles en ${sourceWarehouse}.`
            });
            return;
        }

        setIsTransferring(true);

        try {
            const productRef = doc(db, 'inventory_items', selectedProduct.id);
            
            // Actualizar stock de ubicaciones de forma atómica en memoria
            let targetFound = false;
            let updatedLocations = selectedProduct.locations.map(loc => {
                if (loc.warehouse === sourceWarehouse) {
                    return { ...loc, quantity: loc.quantity - quantity };
                }
                if (loc.warehouse === targetWarehouse) {
                    targetFound = true;
                    return { ...loc, quantity: loc.quantity + quantity };
                }
                return loc;
            });

            if (!targetFound) {
                updatedLocations.push({ warehouse: targetWarehouse, quantity: quantity, unit: unit });
            }

            // Eliminar ubicaciones con cantidad 0 si aplica para limpieza de estructura limpia
            updatedLocations = updatedLocations.filter(loc => loc.quantity >= 0);

            // Escribir cambios no bloqueantes en Firestore
            updateDocumentNonBlocking(productRef, {
                locations: updatedLocations,
                updatedAt: new Date().toISOString()
            });

            // Registrar log histórico de salida del origen
            const logsRef = collection(db, 'stock_logs');
            addDocumentNonBlocking(logsRef, {
                productId: selectedProduct.id,
                productName: selectedProduct.name,
                sku: selectedProduct.sku,
                type: 'out',
                quantity: quantity,
                unit: unit,
                date: new Date().toISOString(),
                actor: `Transferencia a ${targetWarehouse}`,
                observations: `Intercambio interno de stock`,
                warehouse: sourceWarehouse
            });

            // Registrar log histórico de entrada al destino
            addDocumentNonBlocking(logsRef, {
                productId: selectedProduct.id,
                productName: selectedProduct.name,
                sku: selectedProduct.sku,
                type: 'in',
                quantity: quantity,
                unit: unit,
                date: new Date().toISOString(),
                actor: `Transferencia desde ${sourceWarehouse}`,
                observations: `Intercambio interno de stock`,
                warehouse: targetWarehouse
            });

            toast({
                title: "Intercambio Exitoso",
                description: `Se transfirieron ${quantity} ${unit}(s) de ${selectedProduct.name} con éxito.`,
            });

            // Limpieza de estado
            setSelectedProductId("");
            setSourceWarehouse("");
            setTargetWarehouse("");
            setQuantity(1);
        } catch (err) {
            toast({ variant: "destructive", title: "Error", description: "No se pudo procesar la transferencia." });
        } finally {
            setIsTransferring(false);
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-headline tracking-tight text-primary">Control e Intercambio de Bodegas</h1>
                    <p className="text-muted-foreground">Resumen global de existencias y sistema de intercambio de insumos en tiempo real.</p>
                </div>
            </div>

            {/* Panel de Intercambio de Productos */}
            <Card className="border-2 border-primary/20 shadow-md">
                <CardHeader className="bg-primary/5">
                    <CardTitle className="text-xl font-headline flex items-center gap-2 text-primary">
                        <RefreshCw className="h-5 w-5" />
                        Sistema de Intercambio / Transferencia de Productos
                    </CardTitle>
                    <CardDescription>
                        Mueva existencias de una bodega a otra basándose en el catálogo autorizado de LUBATOL PRO.
                    </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Seleccionar Insumo</label>
                            <Select value={selectedProductId} onValueChange={handleProductChange}>
                                <SelectTrigger className="border-primary/20 h-11">
                                    <SelectValue placeholder="Elija un producto..." />
                                </SelectTrigger>
                                <SelectContent className="max-h-[400px] overflow-y-auto">
                                    {products?.map(p => (
                                        <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Bodega de Origen</label>
                            <Select value={sourceWarehouse} onValueChange={(val) => {
                                setSourceWarehouse(val);
                                const currentLoc = selectedProduct?.locations.find(l => l.warehouse === val);
                                if (currentLoc && currentLoc.unit) setUnit(currentLoc.unit);
                            }}>
                                <SelectTrigger className="border-primary/20 h-11">
                                    <SelectValue placeholder="Origen..." />
                                </SelectTrigger>
                                <SelectContent className="max-h-[300px] overflow-y-auto">
                                    {availableSourceWarehouses.map(loc => (
                                        <SelectItem key={loc.warehouse} value={loc.warehouse}>
                                            {loc.warehouse} ({loc.quantity} {loc.unit || 'Pieza'})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Bodega de Destino</label>
                            <Select value={targetWarehouse} onValueChange={setTargetWarehouse}>
                                <SelectTrigger className="border-primary/20 h-11">
                                    <SelectValue placeholder="Destino..." />
                                </SelectTrigger>
                                <SelectContent className="max-h-[300px] overflow-y-auto">
                                    {allRegisteredWarehouses.map(w => (
                                        <SelectItem key={w} value={w}>{w}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Cantidad ({unit})</label>
                            <Input
                                type="number"
                                min={1}
                                value={quantity}
                                onChange={(e) => setQuantity(Number(e.target.value))}
                                className="border-primary/20 h-11"
                            />
                        </div>

                        <Button 
                            onClick={handleTransfer} 
                            disabled={isTransferring || !selectedProductId || !sourceWarehouse || !targetWarehouse || quantity <= 0}
                            className="bg-accent text-accent-foreground hover:bg-accent/90 h-11 font-bold text-sm uppercase w-full shadow-md"
                        >
                            {isTransferring ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ejecutar Intercambio"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Listado de Bodegas y su Contenido Consolidados */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {warehouses.map((wh) => (
                    <Card key={wh.name} className="overflow-hidden border-none shadow-md hover:shadow-lg transition-shadow">
                        <CardHeader className="bg-primary/5 pb-4">
                            <CardTitle className="flex items-center gap-2 text-xl text-primary uppercase font-headline">
                                <Warehouse className="h-5 w-5" />
                                {wh.name}
                            </CardTitle>
                            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Estatus Operativo Activo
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
                                    {Array.from(wh.units).map(unitItem => (
                                        unitItem && (
                                            <Badge key={unitItem} variant="secondary" className="text-[9px] bg-primary/10 text-primary border-none">
                                                {String(unitItem).toUpperCase()}
                                            </Badge>
                                        )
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
