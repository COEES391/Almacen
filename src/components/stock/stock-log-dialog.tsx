'use client';

import { useState, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { History, Loader2, ArrowDownLeft, ArrowUpRight, Calendar, Table as TableIcon } from 'lucide-react';
import type { StockLog } from '@/lib/definitions';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';

interface StockLogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  typeFilter?: 'in' | 'out';
}

export function StockLogDialog({ open, onOpenChange, typeFilter }: StockLogDialogProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [todayIso, setTodayIso] = useState<string | null>(null);
  const [displayDate, setDisplayDate] = useState<string>('');

  useEffect(() => {
    // Obtenemos el inicio del día de hoy solo en el cliente para evitar errores de hidratación
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    setTodayIso(today.toISOString());
    setDisplayDate(now.toLocaleDateString());
  }, [open]);

  const logsQuery = useMemoFirebase(() => {
    if (!db || !todayIso) return null;
    return query(
      collection(db, 'stock_logs'),
      where('date', '>=', todayIso),
      orderBy('date', 'desc')
    );
  }, [db, todayIso]);

  const { data: logs, isLoading } = useCollection<StockLog>(logsQuery);

  const filteredLogs = logs?.filter(log => !typeFilter || log.type === typeFilter) || [];

  const exportToExcel = () => {
    if (filteredLogs.length === 0) return;

    const dataToExport = filteredLogs.map(log => ({
      Fecha: new Date(log.date).toLocaleDateString(),
      Hora: new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      Tipo: log.type === 'in' ? 'Entrada' : 'Salida',
      Producto: log.productName,
      SKU: log.sku || 'N/A',
      Cantidad: log.quantity,
      Referencia: log.actor,
      Orden: log.orderNumber || 'N/A',
      Vehículo: log.vehicle || 'N/A',
      Almacén: log.warehouse || 'N/A',
      Observaciones: log.observations || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Bitácora");
    
    const fileName = `Bitacora_LUBATOL_${typeFilter === 'in' ? 'Entradas' : typeFilter === 'out' ? 'Salidas' : 'General'}_${displayDate}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    
    toast({
      title: "Excel generado",
      description: "La bitácora actualizada se ha descargado correctamente.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-0">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <DialogTitle className="flex items-center gap-2 text-xl">
                <History className="h-6 w-6 text-primary" />
                Bitácora de Movimientos Real-Time
              </DialogTitle>
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <Calendar className="h-3 w-3" />
                Registros de hoy: {displayDate}
                {!isLoading && todayIso && (
                  <Badge variant="secondary" className="ml-2 text-[10px] bg-green-500/10 text-green-600 border-green-200 animate-pulse">
                    EN VIVO
                  </Badge>
                )}
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={exportToExcel} 
              disabled={filteredLogs.length === 0 || isLoading}
              className="gap-2 border-green-600/30 text-green-700 hover:bg-green-50"
            >
              <TableIcon className="h-4 w-4" />
              Descargar Excel
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden px-6 py-4">
          {isLoading || !todayIso ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-10 w-10 animate-spin text-primary opacity-50" />
              <p className="text-sm text-muted-foreground font-medium">Sincronizando con la nube...</p>
            </div>
          ) : (
            <ScrollArea className="h-full border rounded-lg bg-card shadow-inner">
              <Table>
                <TableHeader className="bg-muted/80 sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-[110px]">Fecha</TableHead>
                    <TableHead className="w-[100px]">Hora</TableHead>
                    <TableHead className="w-[120px]">Tipo</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Cant.</TableHead>
                    <TableHead>Almacén</TableHead>
                    <TableHead>Referencia / Actor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-muted/30 transition-colors animate-in fade-in slide-in-from-left-2 duration-300">
                      <TableCell className="text-xs font-semibold text-muted-foreground">
                        {new Date(log.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-foreground">
                        {new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </TableCell>
                      <TableCell>
                        {log.type === 'in' ? (
                          <Badge variant="outline" className="text-green-700 bg-green-50 border-green-200 gap-1 font-bold">
                            <ArrowDownLeft className="h-3 w-3" /> Entrada
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-700 bg-amber-50 border-amber-200 gap-1 font-bold">
                            <ArrowUpRight className="h-3 w-3" /> Salida
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-foreground truncate max-w-[250px]">{log.productName}</span>
                          {(log.orderNumber || log.sku) && (
                             <span className="text-[10px] flex items-center gap-1 text-primary font-bold">
                               {log.orderNumber && <span className="bg-primary/10 px-1 rounded">ORDEN: {log.orderNumber}</span>}
                               {log.sku && <span className="text-muted-foreground">SKU: {log.sku}</span>}
                             </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="text-lg font-black text-primary tabular-nums">
                          {log.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-muted-foreground">
                        {log.warehouse}
                      </TableCell>
                      <TableCell className="text-xs italic text-muted-foreground font-medium">
                        {log.actor}
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredLogs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-24 text-muted-foreground">
                        <div className="flex flex-col items-center gap-2 opacity-50">
                          <Calendar className="h-10 w-10 mb-2" />
                          <p className="font-bold">Esperando movimientos hoy...</p>
                          <p className="text-xs">Cualquier registro nuevo aparecerá aquí al instante.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </div>
        <DialogFooter className="p-4 bg-muted/20 border-t">
          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight w-full text-center">
            StokTrack Pro - Lubricantes Automotrices de Toluca | Sincronización Real-Time Activa
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
