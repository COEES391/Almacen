'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type { Product, StockLog } from '@/lib/definitions';
import { Barcode, PackageSearch, Printer, Car, Loader2, CheckCircle2, Warehouse } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Separator } from '@/components/ui/separator';
import { Logo } from '@/components/icons';
import { cn } from '@/lib/utils';

const stockLogSchema = z.object({
  skuSearch: z.string().optional(),
  productId: z.string({ required_error: 'Se requiere seleccionar un producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  unit: z.enum(['Pieza', 'Caja', 'Garrafa', 'Cubeta', 'Tambo'], { required_error: 'La unidad es obligatoria.' }),
  actor: z.string().min(1, 'Especifique el destino/solicitante.'),
  observations: z.string().optional(),
  vehicle: z.string().optional(),
  orderNumber: z.string().optional(),
  warehouse: z.string().min(1, 'Seleccione almacén de origen.'),
});

type StockOutFormProps = {
    products: Product[];
    logs: StockLog[];
}

export function StockOutForm({ products, logs }: StockOutFormProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const skuInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingValues, setPendingValues] = useState<z.infer<typeof stockLogSchema> | null>(null);
  
  const allRegisteredWarehouses = useMemo(() => {
    const warehouses = new Set<string>();
    products.forEach(p => {
      p.locations?.forEach(loc => {
        if (loc.warehouse) warehouses.add(loc.warehouse);
      });
    });
    return Array.from(warehouses).sort();
  }, [products]);

  const getNextOrderNumber = () => {
    const year = new Date().getFullYear();
    const yearPrefix = `${year}-`;
    const currentYearOrders = logs
        .filter(log => log.orderNumber?.startsWith(yearPrefix))
        .map(log => parseInt(log.orderNumber?.replace(yearPrefix, '') || '0', 10));
    const lastSequence = currentYearOrders.length > 0 ? Math.max(...currentYearOrders) : 0;
    return `${year}-${lastSequence + 1}`;
  };

  const form = useForm<z.infer<typeof stockLogSchema>>({
    resolver: zodResolver(stockLogSchema),
    defaultValues: {
      skuSearch: '',
      productId: '',
      quantity: 1,
      unit: 'Pieza',
      actor: '',
      observations: '',
      vehicle: '',
      orderNumber: getNextOrderNumber(),
      warehouse: '',
    },
  });

  const skuValue = form.watch('skuSearch');
  useEffect(() => {
    if (skuValue && skuValue.length >= 2) {
      const matchedProduct = products.find(p => 
        p.sku.toLowerCase() === skuValue.toLowerCase() || 
        p.name.toLowerCase().includes(skuValue.toLowerCase())
      );
      if (matchedProduct) {
        form.setValue('productId', matchedProduct.id);
        if (matchedProduct.locations.length > 0) {
            const bestLocation = [...matchedProduct.locations].sort((a,b) => b.quantity - a.quantity)[0];
            form.setValue('warehouse', bestLocation.warehouse);
            form.setValue('unit', bestLocation.unit);
        }
      }
    }
  }, [skuValue, products, form]);

  const selectedProductId = form.watch('productId');
  const selectedProduct = products.find(p => p.id === selectedProductId);

  function onSubmit(values: z.infer<typeof stockLogSchema>) {
    if (!selectedProduct) return;
    const sourceLoc = selectedProduct.locations.find(l => l.warehouse === values.warehouse);
    if (!sourceLoc || sourceLoc.quantity < values.quantity) {
        toast({
            variant: "destructive",
            title: "Stock insuficiente",
            description: `Stock: ${sourceLoc?.quantity || 0} en ${values.warehouse}.`,
        });
        return;
    }
    setPendingValues(values);
    setShowConfirm(true);
  }

  async function handleConfirm() {
    if (!db || !selectedProduct || !pendingValues) return;
    
    setIsSubmitting(true);
    setShowConfirm(false);

    try {
        const productRef = doc(db, 'inventory_items', selectedProduct.id);
        const updatedLocations = selectedProduct.locations.map(loc => {
            if (loc.warehouse === pendingValues.warehouse) {
                return { ...loc, quantity: loc.quantity - pendingValues.quantity };
            }
            return loc;
        });

        updateDocumentNonBlocking(productRef, {
            locations: updatedLocations,
            updatedAt: new Date().toISOString()
        });

        const logsRef = collection(db, 'stock_logs');
        addDocumentNonBlocking(logsRef, {
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            sku: selectedProduct.sku,
            type: 'out',
            quantity: pendingValues.quantity,
            unit: pendingValues.unit,
            date: new Date().toISOString(),
            actor: pendingValues.actor,
            observations: pendingValues.observations,
            vehicle: pendingValues.vehicle,
            orderNumber: pendingValues.orderNumber || getNextOrderNumber(),
            warehouse: pendingValues.warehouse
        });

        toast({
            title: "Salida registrada",
            description: `Retirado ${pendingValues.quantity} ${pendingValues.unit}(s).`,
        });

        form.reset({
            skuSearch: '',
            productId: '',
            quantity: 1,
            unit: 'Pieza',
            actor: '',
            observations: '',
            vehicle: '',
            orderNumber: getNextOrderNumber(),
            warehouse: '',
        });
        setPendingValues(null);
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo procesar." });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleOpenPreview = () => {
    if (!selectedProduct) {
      toast({ variant: "destructive", title: "Error", description: "Elija un producto para previsualizar el ticket." });
      return;
    }
    setIsPreviewOpen(true);
  };

  const handlePrintFinal = () => {
    const values = form.getValues();
    const jsonString = JSON.stringify({
        ...values,
        product: selectedProduct?.name,
        sku: selectedProduct?.sku,
        date: new Date().toISOString()
    });
    const ticketData = btoa(encodeURIComponent(jsonString));
    window.open(`/ticket/${encodeURIComponent(ticketData)}`, '_blank');
    setIsPreviewOpen(false);
  };

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <FormField
                control={form.control}
                name="skuSearch"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase font-black">Escaneo Rápido</FormLabel>
                    <FormControl>
                      <Input {...field} ref={skuInputRef} placeholder="SKU o Nombre..." className="h-10 border-primary/20" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="productId"
                render={({ field }) => (
                  <FormItem className="flex flex-col justify-end">
                    <FormLabel className="text-xs uppercase font-black">Producto</FormLabel>
                    <Select onValueChange={(val) => {
                        field.onChange(val);
                        const prod = products.find(p => p.id === val);
                        if (prod && prod.locations.length > 0) {
                            const bestLoc = [...prod.locations].sort((a,b) => b.quantity - a.quantity)[0];
                            form.setValue('warehouse', bestLoc.warehouse);
                            form.setValue('unit', bestLoc.unit);
                        }
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-10 border-primary/20">
                          <SelectValue placeholder="Elegir..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products.map(product => (
                          <SelectItem key={product.id} value={product.id}>
                              {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="actor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-bold">Destino</FormLabel>
                    <FormControl><Input placeholder="..." {...field} className="h-10 border-primary/20" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="vehicle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-bold">Vehículo</FormLabel>
                    <FormControl><Input placeholder="..." {...field} className="h-10 border-primary/20" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="warehouse"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-bold">Origen</FormLabel>
                    <Select onValueChange={(val) => {
                        field.onChange(val);
                        const loc = selectedProduct?.locations.find(l => l.warehouse === val);
                        if (loc) form.setValue('unit', loc.unit);
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-10 border-primary/20">
                          <SelectValue placeholder="Bodega..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {allRegisteredWarehouses.map(w => (
                          <SelectItem key={w} value={w}>{w}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </div>

          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-bold">Cant.</FormLabel>
                    <FormControl><Input type="number" {...field} className="h-10 border-primary/20" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-bold">Unidad</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                          <SelectTrigger className="h-10 border-primary/20">
                              <SelectValue />
                          </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                          <SelectItem value="Pieza">Pieza</SelectItem>
                          <SelectItem value="Caja">Caja</SelectItem>
                          <SelectItem value="Garrafa">Garrafa</SelectItem>
                          <SelectItem value="Cubeta">Cubeta</SelectItem>
                          <SelectItem value="Tambo">Tambo</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="orderNumber"
                render={({ field }) => (
                  <FormItem className="col-span-2 sm:col-span-1">
                    <FormLabel className="text-[10px] uppercase font-bold">Folio</FormLabel>
                    <FormControl><Input {...field} className="h-10 border-primary/20" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </div>

          <div className="flex flex-col gap-3">
            <Button type="submit" className="w-full bg-accent text-accent-foreground h-12 text-md font-black uppercase shadow-lg" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Registrar Salida'}
            </Button>
            <Button type="button" variant="outline" onClick={handleOpenPreview} className="gap-2 h-10 border-primary/20 text-xs font-bold">
              <Printer className="h-4 w-4" /> Previsualizar
            </Button>
          </div>

          <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
              <DialogContent className="w-[98vw] sm:max-w-4xl max-h-[95vh] overflow-y-auto p-4 sm:p-8 bg-white border-none shadow-2xl rounded-none">
                  {/* Formato Estilo Imagen Proporcionada */}
                  <div className="flex flex-col text-[10px] text-black font-sans leading-tight">
                    {/* Header */}
                    <div className="flex items-start justify-between border-b-2 border-black pb-2 mb-4">
                      <div className="flex flex-col gap-1 w-1/3">
                        <Logo className="h-10 w-10 text-black" />
                        <p className="font-bold text-[8px]">Comercializadora Lubatol PRO S.A de C.V.</p>
                      </div>
                      <div className="flex-1 text-center">
                        <h2 className="text-xl font-bold uppercase">Orden de Salida</h2>
                        <p className="font-bold text-[10px]">(ALMACÉN DE PRODUCTOS LUBATOL)</p>
                        <p className="font-bold">LUBATOL PRO TOLUCA</p>
                      </div>
                      <div className="w-1/3 flex flex-col items-end gap-2">
                        <div className="flex gap-2 items-center">
                          <span className="font-bold">FECHA:</span>
                          <span className="border-b border-black min-w-[120px] text-center">{new Date().toLocaleDateString('es-MX')}</span>
                        </div>
                        <div className="flex gap-2 items-center">
                          <span className="text-lg font-bold">Nº</span>
                          <span className="text-lg font-bold border border-black px-4 bg-gray-100">{form.getValues('orderNumber')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-2 gap-x-8 gap-y-3 mb-4 p-2 border border-black rounded-lg">
                      <div className="flex gap-2">
                        <span className="font-bold shrink-0">DESTINO:</span>
                        <span className="border-b border-black flex-1 uppercase">{form.getValues('actor')}</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="font-bold shrink-0">VÍA DE SALIDA:</span>
                        <span className="border-b border-black flex-1">Terrestre / Almacén</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="font-bold shrink-0">NOMBRE:</span>
                        <span className="border-b border-black flex-1 uppercase">SISTEMA LUBATOL PRO</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="font-bold shrink-0">CHOFER:</span>
                        <span className="border-b border-black flex-1 uppercase">A DESIGNAR</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="font-bold shrink-0">DIRECCIÓN:</span>
                        <span className="border-b border-black flex-1">CARRETERA TOLUCA-MÉXICO KM 45</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="font-bold shrink-0">VEHÍCULO:</span>
                        <span className="border-b border-black flex-1 uppercase">{form.getValues('vehicle') || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 flex-1">
                        <div className="flex gap-2">
                          <span className="font-bold shrink-0">TELÉFONO:</span>
                          <span className="border-b border-black flex-1">722 123 4567</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-bold shrink-0">FECHA REINGRESO:</span>
                          <span className="border-b border-black flex-1">N/A</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <span className="font-bold shrink-0">PLACAS:</span>
                        <span className="border-b border-black flex-1 uppercase">MX-990-LP</span>
                      </div>
                    </div>

                    {/* Categories Checkboxes */}
                    <div className="flex justify-center gap-12 mb-4 font-bold">
                      <div className="flex items-center gap-2">EQUIPO ( <span className="px-2"> </span> )</div>
                      <div className="flex items-center gap-2">HERRAMIENTA ( <span className="px-2"> </span> )</div>
                      <div className="flex items-center gap-2">MATERIAL ( <span className="px-2">X</span> )</div>
                    </div>

                    {/* Main Table */}
                    <div className="border border-black mb-4">
                      <div className="grid grid-cols-[80px_1fr_150px_150px] bg-gray-200 border-b border-black text-center font-bold">
                        <div className="border-r border-black py-1">CANT.</div>
                        <div className="border-r border-black py-1">DESCRIPCIÓN</div>
                        <div className="border-r border-black py-1">AREA</div>
                        <div className="py-1">No. DE ACTIVO FIJO</div>
                      </div>
                      {/* Fila del producto actual */}
                      <div className="grid grid-cols-[80px_1fr_150px_150px] border-b border-black text-center min-h-[30px] items-center">
                        <div className="border-r border-black py-2 font-bold text-sm">{form.getValues('quantity')} {form.getValues('unit')}</div>
                        <div className="border-r border-black py-2 px-2 text-left uppercase font-bold text-sm">{selectedProduct?.name} ({selectedProduct?.sku})</div>
                        <div className="border-r border-black py-2 uppercase">{form.getValues('actor')}</div>
                        <div className="py-2">---</div>
                      </div>
                      {/* Filas vacías para estética */}
                      {[1,2,3,4,5,6].map(i => (
                        <div key={i} className="grid grid-cols-[80px_1fr_150px_150px] border-b border-black last:border-b-0 min-h-[25px]">
                          <div className="border-r border-black"></div>
                          <div className="border-r border-black"></div>
                          <div className="border-r border-black"></div>
                          <div></div>
                        </div>
                      ))}
                    </div>

                    {/* Observaciones */}
                    <div className="flex gap-2 mb-8 border border-black p-2 rounded">
                      <span className="font-bold shrink-0 uppercase">Observaciones:</span>
                      <span className="flex-1 italic">"{form.getValues('observations') || 'SIN OBSERVACIONES ADICIONALES'}"</span>
                    </div>

                    {/* Firmas */}
                    <div className="grid grid-cols-5 gap-2 text-center items-end mt-4 mb-4">
                      <div className="space-y-1">
                        <div className="border-t border-black pt-1 font-bold text-[9px] uppercase">SOLICITA:</div>
                        <div className="text-[8px] opacity-60">NOMBRE Y FIRMA</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-t border-black pt-1 font-bold text-[9px] uppercase">RECIBE:</div>
                        <div className="text-[8px] opacity-60">NOMBRE Y FIRMA</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-t border-black pt-1 font-bold text-[9px] uppercase">AUTORIZA:</div>
                        <div className="text-[8px] opacity-60">DIRECCIÓN / GERENCIA</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-t border-black pt-1 font-bold text-[9px] uppercase">JEFE DE ALMACEN:</div>
                        <div className="text-[8px] opacity-60">VALIDACIÓN CONTROL</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-t border-black pt-1 font-bold text-[9px] uppercase">ENTREGA:</div>
                        <div className="text-[8px] opacity-60">DESPACHADOR</div>
                      </div>
                    </div>

                    {/* Footer note */}
                    <div className="text-[7px] font-bold mt-4 uppercase flex justify-between opacity-50 border-t border-black pt-1">
                      <span>DISTRIBUCIÓN: ORIGINAL - ALMACÉN</span>
                      <span>COPIA AZUL - VIGILANCIA</span>
                      <span>COPIA ROSA - RECIBE</span>
                      <span>COPIA AMARILLA - QUIEN SOLICITA</span>
                    </div>
                  </div>

                  <DialogFooter className="p-4 bg-muted/10 border-t flex flex-col sm:flex-row gap-2 mt-4 no-print">
                      <Button variant="ghost" className="w-full sm:w-auto font-black text-[10px] uppercase" onClick={() => setIsPreviewOpen(false)}>Cerrar Vista</Button>
                      <Button onClick={handlePrintFinal} className="w-full sm:w-auto bg-black text-white hover:bg-gray-800 font-black text-[10px] uppercase gap-2">
                          <Printer className="h-3 w-3" /> Imprimir Orden Oficial
                      </Button>
                  </DialogFooter>
              </DialogContent>
          </Dialog>
        </form>
      </Form>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent className="w-[95vw] sm:max-w-md border-none shadow-2xl rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#6a1b31] uppercase font-black flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Confirmar Registro de Salida
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="text-sm pt-2 text-muted-foreground">
                ¿Son correctos los datos seleccionados para esta salida de mercancía?
                {pendingValues && (
                  <div className="mt-4 p-4 bg-muted/50 rounded-xl space-y-2 border border-primary/5">
                    <div className="font-bold text-primary uppercase text-[10px]">Resumen de Salida:</div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <span className="text-muted-foreground">Producto:</span>
                      <span className="font-bold text-right truncate">{selectedProduct?.name}</span>
                      <span className="text-muted-foreground">Cantidad:</span>
                      <span className="font-bold text-right">{pendingValues.quantity} {pendingValues.unit}(s)</span>
                      <span className="text-muted-foreground">Origen:</span>
                      <span className="font-bold text-right">{pendingValues.warehouse}</span>
                      <span className="text-muted-foreground">Destino:</span>
                      <span className="font-bold text-right">{pendingValues.actor}</span>
                      <span className="text-muted-foreground">Vehículo:</span>
                      <span className="font-bold text-right">{pendingValues.vehicle || 'N/A'}</span>
                      <span className="text-muted-foreground">Folio:</span>
                      <span className="font-bold text-right">{pendingValues.orderNumber}</span>
                    </div>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="w-full sm:w-auto font-bold uppercase text-[10px] h-10 rounded-xl">Revisar Datos</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirm}
              className="w-full sm:w-auto bg-primary text-white hover:bg-primary/90 font-bold uppercase text-[10px] h-10 rounded-xl shadow-md"
            >
              Confirmar y Registrar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
