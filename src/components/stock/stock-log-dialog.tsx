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
import { History, Loader2, ArrowDownLeft, ArrowUpRight, Calendar as CalendarIcon, Table as TableIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import type { StockLog } from '@/lib/definitions';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import { format, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface StockLogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  typeFilter?: 'in' | 'out';
}

export function StockLogDialog({ open, onOpenChange, typeFilter }: StockLogDialogProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dateRange = useMemoFirebase(() => {
    if (!selectedDate) return null;
    return {
      start: startOfDay(selectedDate).toISOString(),
      end: endOfDay(selectedDate).toISOString()
    };
  }, [selectedDate]);

  const logsQuery = useMemoFirebase(() => {
    if (!db || !dateRange) return null;
    return query(
      collection(db, 'stock_logs'),
      where('date', '>=', dateRange.start),
      where('date', '<=', dateRange.end),
      orderBy('date', 'desc')
    );
  }, [db, dateRange]);

  const { data: logs, isLoading } = useCollection<StockLog>(logsQuery);

  const filteredLogs = logs?.filter(log => !typeFilter || log.type === typeFilter) || [];

  const exportToExcel = () => {
    if (filteredLogs.length === 0) return;

    const dataToExport = filteredLogs.map(log => ({
      Fecha: format(new Date(log.date), 'dd/MM/yyyy'),
      Hora: format(new Date(log.date), 'HH:mm'),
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
    
    const fileName = `Bitacora_LUBATOL_${typeFilter === 'in' ? 'Entradas' : typeFilter === 'out' ? 'Salidas' : 'General'}_${format(selectedDate, 'yyyy-MM-dd')}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    
    toast({
      title: "Excel generado",
      description: `La bitácora del día ${format(selectedDate, 'dd/MM/yyyy')} se ha descargado correctamente.`,
    });
  };

  const isToday = format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

  if (!mounted) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-0 border-b bg-muted/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4">
            <div className="space-y-1">
              <DialogTitle className="flex items-center gap-2 text-xl">
                <History className="h-6 w-6 text-primary" />
                Bitácora de Movimientos
              </DialogTitle>
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <CalendarIcon className="h-3 w-3" />
                Consulta de registros por fecha
                {isToday && (
                  <Badge variant="outline" className="ml-2 text-[10px] bg-green-500/10 text-green-600 border-green-200 animate-pulse font-bold">
                    EN VIVO
                  </Badge>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-[240px] justify-start text-left font-normal border-primary/20",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                    {selectedDate ? format(selectedDate, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    initialFocus
                    locale={es}
                  />
                </PopoverContent>
              </Popover>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={exportToExcel} 
                disabled={filteredLogs.length === 0 || isLoading}
                className="gap-2 border-green-600/30 text-green-700 hover:bg-green-50"
              >
                <TableIcon className="h-4 w-4" />
                Excel
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden px-6 py-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-10 w-10 animate-spin text-primary opacity-50" />
              <p className="text-sm text-muted-foreground font-medium">Sincronizando con la nube...</p>
            </div>
          ) : (
            <ScrollArea className="h-full border rounded-lg bg-card shadow-inner">
              <Table>
                <TableHeader className="bg-muted/80 sticky top-0 z-10">
                  <TableRow>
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
                      <TableCell className="text-xs font-bold text-primary">
                        {format(new Date(log.date), 'HH:mm')}
                      </TableCell>
                      <TableCell>
                        {log.type === 'in' ? (
                          <Badge variant="outline" className="text-green-700 bg-green-50 border-green-200 gap-1 font-bold text-[10px]">
                            <ArrowDownLeft className="h-3 w-3" /> ENTRADA
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-700 bg-amber-50 border-amber-200 gap-1 font-bold text-[10px]">
                            <ArrowUpRight className="h-3 w-3" /> SALIDA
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
                      <TableCell colSpan={6} className="text-center py-24 text-muted-foreground">
                        <div className="flex flex-col items-center gap-2 opacity-50">
                          <CalendarIcon className="h-10 w-10 mb-2" />
                          <p className="font-bold">No se encontraron movimientos</p>
                          <p className="text-xs">Para el día {format(selectedDate, "PPP", { locale: es })}</p>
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
