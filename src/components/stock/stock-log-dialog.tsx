'use client';

import { useState, useEffect, useMemo } from 'react';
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
import { History, Loader2, ArrowDownLeft, ArrowUpRight, Calendar as CalendarIcon, Table as TableIcon } from 'lucide-react';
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
  filterTransfers?: boolean;
}

export function StockLogDialog({ open, onOpenChange, typeFilter, filterTransfers }: StockLogDialogProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [mounted, setMounted] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dateRange = useMemo(() => {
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

  const filteredLogs = useMemo(() => {
    if (!logs) return [];
    return logs.filter(log => {
      const passesType = !typeFilter || log.type === typeFilter;
      const passesTransfer = !filterTransfers || log.observations === 'Intercambio interno de stock';
      return passesType && passesTransfer;
    });
  }, [logs, typeFilter, filterTransfers]);

  const exportToExcel = () => {
    if (filteredLogs.length === 0) return;

    const dataToExport = filteredLogs.map(log => ({
      Fecha: format(new Date(log.date), 'dd/MM/yyyy'),
      Hora: format(new Date(log.date), 'HH:mm'),
      Tipo: log.type === 'in' ? 'Entrada' : 'Salida',
      Producto: log.productName,
      SKU: log.sku || 'N/A',
      Cantidad: log.quantity,
      Unidad: log.unit || 'Pieza',
      Referencia: log.actor,
      Orden: log.orderNumber || 'N/A',
      Vehículo: log.vehicle || 'N/A',
      Almacén: log.warehouse || 'N/A',
      Observaciones: log.observations || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Bitácora");
    
    const fileName = `Bitacora_LUBATOL_${filterTransfers ? 'Bodegas' : typeFilter === 'in' ? 'Entradas' : typeFilter === 'out' ? 'Salidas' : 'General'}_${format(selectedDate, 'yyyy-MM-dd')}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    
    toast({
      title: "Excel generado",
      description: `La bitácora se ha descargado correctamente.`,
    });
  };

  const isToday = mounted && format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

  if (!mounted) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-2xl border-primary/20">
        <DialogHeader className="p-6 pb-4 border-b bg-muted/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <DialogTitle className="flex items-center gap-2 text-xl font-headline text-primary">
                <History className="h-6 w-6" />
                Bitácora de {filterTransfers ? 'Intercambios' : 'Movimientos'}
                <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary border-none text-xs font-black">
                  {filteredLogs.length} REGISTROS
                </Badge>
              </DialogTitle>
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <CalendarIcon className="h-3 w-3" />
                {filterTransfers ? 'Registros de intercambios entre bodegas' : 'Consulta de registros históricos'}
                {isToday && (
                  <Badge variant="outline" className="ml-2 text-[10px] bg-green-500/10 text-green-600 border-green-200 animate-pulse font-bold">
                    EN VIVO
                  </Badge>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-[260px] justify-start text-left font-normal border-primary/20 hover:border-primary/50 transition-colors shadow-sm",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                    {selectedDate ? format(selectedDate, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 shadow-2xl border-none bg-transparent" align="end" sideOffset={8}>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      if (date) {
                        setSelectedDate(date);
                        setIsCalendarOpen(false);
                      }
                    }}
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
                className="gap-2 border-green-600/30 text-green-700 hover:bg-green-50 font-bold"
              >
                <TableIcon className="h-4 w-4" />
                Excel
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden px-6 py-4 bg-muted/5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-10 w-10 animate-spin text-primary opacity-50" />
              <p className="text-sm text-muted-foreground font-medium">Sincronizando con la nube...</p>
            </div>
          ) : (
            <ScrollArea type="always" className="h-full border rounded-lg bg-card shadow-sm border-primary/10 pr-8">
              <Table>
                <TableHeader className="bg-muted/80 sticky top-0 z-10 shadow-sm">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[100px] font-bold text-primary/70">Hora</TableHead>
                    <TableHead className="w-[120px] font-bold text-primary/70">Tipo</TableHead>
                    <TableHead className="font-bold text-primary/70">Producto</TableHead>
                    <TableHead className="text-right font-bold text-primary/70">Cant.</TableHead>
                    <TableHead className="font-bold text-primary/70">Almacén</TableHead>
                    <TableHead className="font-bold text-primary/70">Referencia / Actor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="text-xs font-black text-primary">
                        {format(new Date(log.date), 'HH:mm')}
                      </TableCell>
                      <TableCell>
                        {log.type === 'in' ? (
                          <Badge variant="outline" className="text-green-700 bg-green-50 border-green-200 gap-1 font-bold text-[10px] py-0.5">
                            <ArrowDownLeft className="h-3 w-3" /> ENTRADA
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-700 bg-amber-50 border-amber-200 gap-1 font-bold text-[10px] py-0.5">
                            <ArrowUpRight className="h-3 w-3" /> SALIDA
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col max-w-[280px]">
                          <span className="font-bold text-sm text-foreground truncate">{log.productName}</span>
                          {(log.orderNumber || log.sku) && (
                             <span className="text-[10px] flex items-center gap-1 mt-0.5">
                               {log.orderNumber && <Badge variant="secondary" className="px-1 py-0 h-auto text-[9px] bg-primary/10 text-primary border-none">ORDEN: {log.orderNumber}</Badge>}
                               {log.sku && <span className="text-muted-foreground ml-1">SKU: {log.sku}</span>}
                             </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="text-lg font-black text-primary tabular-nums">
                          {log.quantity} <span className="text-[10px] text-muted-foreground uppercase">{log.unit || 'Pieza'}</span>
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
                        <div className="flex flex-col items-center gap-2 opacity-40">
                          <CalendarIcon className="h-12 w-12 mb-2 text-primary/40" />
                          <p className="font-bold text-lg">0 registros</p>
                          <p className="text-sm">No hay actividad {filterTransfers ? 'de intercambios' : 'de stock'} para este día</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </div>
        <DialogFooter className="p-3 bg-muted/20 border-t">
          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight w-full text-center opacity-70">
            LUBATOL PRO - Lubricantes Automotrices de Toluca | Sincronización Real-Time Activa
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
