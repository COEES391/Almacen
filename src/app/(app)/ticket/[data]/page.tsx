'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Printer, ChevronLeft } from "lucide-react";
import Link from 'next/link';

export default function TicketViewPage() {
    const params = useParams();
    const [ticketData, setTicketData] = useState<any>(null);

    useEffect(() => {
        if (params.data) {
            try {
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
                    <p className="text-sm">Los datos de la orden no son válidos.</p>
                </div>
                <Button variant="outline" onClick={() => window.close()}>Cerrar Ventana</Button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white p-0 sm:p-10 flex flex-col items-center">
            {/* Controles no imprimibles */}
            <div className="no-print w-full max-w-4xl flex justify-between mb-8">
                <Link href="/stock-out">
                    <Button variant="outline" className="gap-2">
                        <ChevronLeft className="h-4 w-4" /> Volver
                    </Button>
                </Link>
                <Button onClick={() => window.print()} className="gap-2 bg-black text-white">
                    <Printer className="h-4 w-4" /> Imprimir Documento Oficial
                </Button>
            </div>

            {/* Formato de Ticket Estilo Imagen */}
            <div className="w-full max-w-4xl bg-white p-8 border border-black text-[11px] text-black font-sans leading-tight print:border-none print:p-0">
                {/* Cabecera */}
                <div className="flex items-start justify-between border-b-2 border-black pb-4 mb-6">
                    <div className="w-1/4">
                        <Logo className="h-16 w-16 text-black" />
                        <p className="font-bold text-[9px] mt-2">Lubricantes Automotrices de Toluca S.A. de C.V.</p>
                    </div>
                    <div className="flex-1 text-center">
                        <h1 className="text-2xl font-black uppercase tracking-tight">ORDEN DE SALIDA</h1>
                        <p className="font-bold text-xs mt-1">(ALMACÉN DE PRODUCTOS TERMINADOS)</p>
                        <p className="font-bold text-sm">COMPLEJO TOLUCA</p>
                    </div>
                    <div className="w-1/4 flex flex-col items-end gap-3">
                        <div className="flex gap-2 items-center">
                            <span className="font-bold">FECHA:</span>
                            <span className="border-b border-black min-w-[140px] text-center font-bold">
                                {new Date(ticketData.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </span>
                        </div>
                        <div className="flex gap-2 items-center">
                            <span className="text-xl font-bold">Nº</span>
                            <span className="text-2xl font-black border-2 border-black px-6 py-1 bg-gray-50 min-w-[100px] text-center">
                                {ticketData.orderNumber}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Grid de Información Principal */}
                <div className="grid grid-cols-2 gap-x-12 gap-y-4 mb-6 p-4 border border-black rounded-lg">
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">DESTINO:</span>
                        <span className="border-b border-black flex-1 font-bold uppercase">{ticketData.actor}</span>
                    </div>
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">VÍA DE SALIDA:</span>
                        <span className="border-b border-black flex-1 font-bold">TERRESTRE / LOCAL</span>
                    </div>
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">NOMBRE:</span>
                        <span className="border-b border-black flex-1 font-bold uppercase">SISTEMA LUBATOL PRO</span>
                    </div>
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">CHOFER:</span>
                        <span className="border-b border-black flex-1 font-bold uppercase">A DESIGNAR POR LOGÍSTICA</span>
                    </div>
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">DIRECCIÓN:</span>
                        <span className="border-b border-black flex-1 font-bold">PLANTA TOLUCA - EDO. MÉXICO</span>
                    </div>
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">VEHÍCULO:</span>
                        <span className="border-b border-black flex-1 font-bold uppercase">{ticketData.vehicle || 'N/A'}</span>
                    </div>
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">TELÉFONO:</span>
                        <span className="border-b border-black flex-1 font-bold">722 000 0000</span>
                    </div>
                    <div className="flex gap-2">
                        <span className="font-bold shrink-0">PLACAS:</span>
                        <span className="border-b border-black flex-1 font-bold uppercase">OPERATIVO LP</span>
                    </div>
                </div>

                {/* Categorías Checkboxes */}
                <div className="flex justify-center gap-16 mb-6 font-black text-xs">
                    <div className="flex items-center gap-2">EQUIPO ( <span className="px-3"> </span> )</div>
                    <div className="flex items-center gap-2">HERRAMIENTA ( <span className="px-3"> </span> )</div>
                    <div className="flex items-center gap-2 underline">MATERIAL ( <span className="px-3">X</span> )</div>
                </div>

                {/* Tabla de Contenido */}
                <div className="border-2 border-black mb-6">
                    <div className="grid grid-cols-[100px_1fr_180px_180px] bg-gray-200 border-b-2 border-black text-center font-black text-[10px]">
                        <div className="border-r-2 border-black py-2">CANT.</div>
                        <div className="border-r-2 border-black py-2">DESCRIPCIÓN</div>
                        <div className="border-r-2 border-black py-2">AREA</div>
                        <div className="py-2">No. DE ACTIVO FIJO</div>
                    </div>
                    
                    {/* Fila del Insumo */}
                    <div className="grid grid-cols-[100px_1fr_180px_180px] border-b border-black text-center items-center min-h-[40px]">
                        <div className="border-r-2 border-black py-3 font-black text-sm">{ticketData.quantity} {ticketData.unit}</div>
                        <div className="border-r-2 border-black py-3 px-4 text-left font-black text-sm uppercase">
                            {ticketData.product} <span className="text-[10px] ml-2 opacity-70">[{ticketData.sku}]</span>
                        </div>
                        <div className="border-r-2 border-black py-3 font-bold uppercase">{ticketData.actor}</div>
                        <div className="py-3 font-bold">---</div>
                    </div>

                    {/* Filas de Relleno para igualar el diseño visual de la imagen */}
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                        <div key={i} className="grid grid-cols-[100px_1fr_180px_180px] border-b border-black last:border-b-0 min-h-[30px]">
                            <div className="border-r-2 border-black"></div>
                            <div className="border-r-2 border-black"></div>
                            <div className="border-r-2 border-black"></div>
                            <div></div>
                        </div>
                    ))}
                </div>

                {/* Observaciones */}
                <div className="border-2 border-black p-4 rounded mb-10 bg-gray-50/30 min-h-[60px]">
                    <span className="font-black uppercase text-[10px] block mb-2 underline">Observaciones de Salida:</span>
                    <p className="italic text-sm font-medium">"{ticketData.observations || 'REGISTRO DE SALIDA ESTÁNDAR SIN ANOTACIONES ADICIONALES.'}"</p>
                </div>

                {/* Firmas de Autorización */}
                <div className="grid grid-cols-5 gap-4 text-center items-end mt-12">
                    <div className="flex flex-col gap-2">
                        <div className="border-t-2 border-black pt-2 font-black text-[10px] uppercase">SOLICITA</div>
                        <span className="text-[8px] opacity-60">FIRMA DEL SOLICITANTE</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="border-t-2 border-black pt-2 font-black text-[10px] uppercase">RECIBE</div>
                        <span className="text-[8px] opacity-60">FIRMA DE CONFORMIDAD</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="border-t-2 border-black pt-2 font-black text-[10px] uppercase">AUTORIZA</div>
                        <span className="text-[8px] opacity-60">DIRECCIÓN GENERAL</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="border-t-2 border-black pt-2 font-black text-[10px] uppercase">JEFE ALMACÉN</div>
                        <span className="text-[8px] opacity-60">VALIDACIÓN SISTEMA</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="border-t-2 border-black pt-2 font-black text-[10px] uppercase">ENTREGA</div>
                        <span className="text-[8px] opacity-60">RESP. DESPACHO</span>
                    </div>
                </div>

                {/* Footer Copy */}
                <div className="mt-12 flex justify-between text-[8px] font-black text-gray-500 uppercase border-t border-black pt-2 tracking-widest">
                    <span>ORIGINAL: ALMACÉN CENTRAL</span>
                    <span>COPIA AZUL: VIGILANCIA</span>
                    <span>COPIA ROSA: RECEPTOR</span>
                    <span>COPIA AMARILLA: SOLICITANTE</span>
                </div>
            </div>

            <style jsx global>{`
                @media print {
                    body { background: white !important; }
                    .no-print { display: none !important; }
                    .print\\:border-none { border: none !important; }
                    .print\\:p-0 { padding: 0 !important; }
                    @page { margin: 0.5cm; }
                }
            `}</style>
        </div>
    );
}
