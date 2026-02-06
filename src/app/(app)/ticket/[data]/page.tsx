
'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Logo } from "@/components/icons";
import { Separator } from "@/components/ui/separator";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TicketViewPage() {
    const params = useParams();
    const [ticketData, setTicketData] = useState<any>(null);

    useEffect(() => {
        if (params.data) {
            try {
                const decoded = JSON.parse(decodeURIComponent(atob(params.data as string)));
                setTicketData(decoded);
            } catch (e) {
                console.error("Error decoding ticket data", e);
            }
        }
    }, [params.data]);

    if (!ticketData) {
        return (
            <div className="flex items-center justify-center min-h-screen p-4">
                <p>Cargando ticket o datos inválidos...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-muted/30 p-4">
            <Card className="w-full max-w-sm shadow-xl border-none">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto mb-2">
                        <Logo className="h-10 w-10 text-primary"/>
                    </div>
                    <CardTitle className="text-lg font-headline uppercase">Lubricantes Automotrices de Toluca</CardTitle>
                    <CardDescription className="text-xs">COMPROBANTE DIGITAL DE SALIDA</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                    <div className="text-center text-xs text-muted-foreground">
                        {new Date(ticketData.date).toLocaleString()}
                    </div>
                    
                    <Separator className="border-dashed" />
                    
                    <div className="space-y-2">
                        <div className="flex flex-col">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase">Producto</span>
                            <span className="text-sm font-medium">{ticketData.product}</span>
                        </div>
                        <div className="flex justify-between">
                            <div className="flex flex-col">
                                <span className="font-bold text-[10px] text-muted-foreground uppercase">SKU</span>
                                <span>{ticketData.sku}</span>
                            </div>
                            <div className="flex flex-col text-right">
                                <span className="font-bold text-[10px] text-muted-foreground uppercase">Cantidad</span>
                                <span className="text-lg font-bold">{ticketData.quantity}</span>
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase">Destino</span>
                            <span>{ticketData.destination}</span>
                        </div>
                        {ticketData.obs && (
                            <div className="flex flex-col italic text-muted-foreground">
                                <span className="font-bold text-[10px] uppercase not-italic">Observaciones</span>
                                <span>"{ticketData.obs}"</span>
                            </div>
                        )}
                    </div>
                    
                    <Separator className="border-dashed" />
                    
                    <div className="pt-8 text-center">
                        <div className="border-t border-black w-3/4 mx-auto mb-1"></div>
                        <p className="text-[10px] uppercase font-bold">Firma de Recibido</p>
                    </div>

                    <div className="pt-4 flex justify-center no-print">
                        <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-2">
                            <Printer className="h-4 w-4" />
                            Imprimir Copia
                        </Button>
                    </div>
                </CardContent>
            </Card>
            <p className="mt-4 text-[10px] text-muted-foreground">StokTrack Pro - Sistema de Gestión de Inventarios</p>
        </div>
    );
}
