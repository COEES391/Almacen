
'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Logo } from "@/components/icons";
import { Separator } from "@/components/ui/separator";
import { Printer, FileText, Car, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TicketViewPage() {
    const params = useParams();
    const [ticketData, setTicketData] = useState<any>(null);

    useEffect(() => {
        if (params.data) {
            try {
                // Next.js useParams ya decodifica el componente de la URL, 
                // pero a veces los espacios reemplazan a los '+'.
                // Corregimos posibles errores de encoding de Base64.
                const base64 = decodeURIComponent(params.data as string).replace(/ /g, '+');
                const decoded = JSON.parse(decodeURIComponent(atob(base64)));
                setTicketData(decoded);
            } catch (e) {
                console.error("Error decoding ticket data", e);
            }
        }
    }, [params.data]);

    if (!ticketData) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
                <div className="bg-destructive/10 text-destructive p-4 rounded-lg mb-4">
                    <p className="font-bold">Error al cargar la orden</p>
                    <p className="text-sm">Los datos de la orden no son válidos o están corruptos.</p>
                </div>
                <Button variant="outline" onClick={() => window.close()}>Cerrar Ventana</Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-muted/30 p-4">
            <Card className="w-full max-w-2xl shadow-xl border-none">
                <CardHeader className="text-center pb-6 border-b">
                    <div className="mx-auto mb-4">
                        <Logo className="h-12 w-12 text-primary"/>
                    </div>
                    <CardTitle className="text-xl font-headline uppercase tracking-wide">Lubricantes Automotrices de Toluca</CardTitle>
                    <CardDescription className="text-sm font-bold text-primary mt-1">ORDEN DE SALIDA DE ALMACÉN</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8 p-8">
                    <div className="flex justify-between items-start text-sm">
                        <div className="flex flex-col">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1">Fecha y Hora</span>
                            <span className="font-medium">{new Date(ticketData.date || Date.now()).toLocaleString()}</span>
                        </div>
                        <div className="flex flex-col text-right">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1">Estado del Documento</span>
                            <span className="font-bold text-green-600">VALIDADO / AUTORIZADO</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="flex flex-col bg-muted/20 p-3 rounded">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1 flex items-center gap-1">
                                <Hash className="h-3 w-3" />
                                Nº de Orden
                            </span>
                            <span className="text-md font-bold">{ticketData.orderNumber || 'N/A'}</span>
                        </div>
                        <div className="flex flex-col bg-muted/20 p-3 rounded">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1 flex items-center gap-1">
                                <Car className="h-3 w-3" />
                                Vehículo / Unidad
                            </span>
                            <span className="text-md font-bold">{ticketData.vehicle || 'N/A'}</span>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-muted/20 p-4 rounded-lg">
                        <div className="flex flex-col">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1">Producto / Insumo</span>
                            <span className="text-md font-bold text-foreground">{ticketData.product}</span>
                        </div>
                        <div className="flex flex-col md:text-right">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1">Cantidad Solicitada</span>
                            <span className="text-2xl font-black text-primary">{ticketData.quantity} {ticketData.unit}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1">SKU de Control</span>
                            <span className="font-mono text-sm">{ticketData.sku || 'N/A'}</span>
                        </div>
                        <div className="flex flex-col md:text-right">
                            <span className="font-bold text-[10px] text-muted-foreground uppercase mb-1">Destino / Área</span>
                            <span className="font-bold uppercase">{ticketData.actor || 'N/A'}</span>
                        </div>
                    </div>

                    {ticketData.observations && (
                        <div className="flex flex-col bg-amber-50 p-4 rounded border border-amber-100">
                            <span className="font-bold text-[10px] text-amber-800 uppercase mb-1 flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                Observaciones de Despacho
                            </span>
                            <span className="text-sm italic text-amber-900 leading-relaxed">"{ticketData.observations}"</span>
                        </div>
                    )}
                    
                    <div className="pt-12 grid grid-cols-2 gap-8 text-center">
                        <div>
                            <div className="border-t border-muted-foreground/30 w-full mx-auto mb-2"></div>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Firma Almacén</p>
                        </div>
                        <div>
                            <div className="border-t border-muted-foreground/30 w-full mx-auto mb-2"></div>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Firma Recibido</p>
                        </div>
                    </div>

                    <div className="pt-8 flex justify-center no-print">
                        <Button variant="default" size="lg" onClick={() => window.print()} className="gap-2 px-8">
                            <Printer className="h-4 w-4" />
                            Imprimir Orden Oficial
                        </Button>
                    </div>
                </CardContent>
            </Card>
            <p className="mt-6 text-[11px] text-muted-foreground font-medium tracking-tight">StokTrack Pro - Sistema Integral de Control de Inventarios</p>
        </div>
    );
}
