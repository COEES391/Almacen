
'use client';

import { useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { History, Loader2, ArrowDownLeft, ArrowUpRight, Calendar } from 'lucide-react';
import type { StockLog } from '@/lib/definitions';

interface StockLogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  typeFilter?: 'in' | 'out';
}

export function StockLogDialog({ open, onOpenChange, typeFilter }: StockLogDialogProps) {
  const db = useFirestore();
  
  // Obtenemos el inicio del día de hoy para filtrar
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = today.toISOString();

  const logsQuery = useMemoFirebase(() => {
    if (!db) return null;
    let q = query(
      collection(db, 'stock_logs'),
      where('date', '>=', todayIso),
      orderBy('date', 'desc')
    );
    return q;
  }, [db, todayIso]);

  const { data: logs, isLoading } = useCollection<StockLog>(logsQuery);

  const filteredLogs = logs?.filter(log => !typeFilter || log.type === typeFilter) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Bitácora de Movimientos
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            <Calendar className="h-3 w-3" />
            Mostrando registros de hoy: {new Date().toLocaleDateString()}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden mt-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Cargando registros...</p>
            </div>
          ) : (
            <ScrollArea className="h-full border rounded-md">
              <Table>
                <TableHeader className="bg-muted/50 sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-[100px]">Hora</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Cant.</TableHead>
                    <TableHead>Referencia / Actor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs font-medium">
                        {new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </TableCell>
                      <TableCell>
                        {log.type === 'in' ? (
                          <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200 gap-1">
                            <ArrowDownLeft className="h-3 w-3" /> Entrada
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-600 bg-amber-50 border-amber-200 gap-1">
                            <ArrowUpRight className="h-3 w-3" /> Salida
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-xs truncate max-w-[200px]">{log.productName}</span>
                          {log.orderNumber && <span className="text-[10px] text-muted-foreground">Orden: {log.orderNumber}</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-black text-primary">
                        {log.quantity}
                      </TableCell>
                      <TableCell className="text-xs italic text-muted-foreground">
                        {log.actor}
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredLogs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                        No hay movimientos registrados hoy.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
