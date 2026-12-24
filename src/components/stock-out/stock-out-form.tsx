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
              <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0 border-none shadow-2xl">
                  <div className="p-8 space-y-6 bg-white">
                      <div className="flex flex-col items-center text-center space-y-2 border-b pb-6">
                          <Logo className="h-12 w-12 text-primary" />
                          <h2 className="text-xl font-headline font-black uppercase tracking-tight text-primary">Lubricantes Automotrices de Toluca</h2>
                          <p className="text-[10px] font-black text-accent uppercase tracking-[0.2em]">Vista Previa: Orden de Salida</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-[11px]">
                          <div className="flex flex-col">
                              <span className="text-muted-foreground font-bold uppercase">Folio de Orden</span>
                              <span className="font-black text-primary text-sm">{form.getValues('orderNumber')}</span>
                          </div>
                          <div className="flex flex-col text-right">
                              <span className="text-muted-foreground font-bold uppercase">Fecha de Emisión</span>
                              <span className="font-black text-primary text-sm">{new Date().toLocaleDateString()}</span>
                          </div>
                      </div>

                      <div className="bg-muted/20 p-4 rounded-xl space-y-4">
                          <div className="flex justify-between items-start">
                              <div className="flex flex-col">
                                  <span className="text-[9px] font-black text-muted-foreground uppercase">Producto / Insumo</span>
                                  <span className="font-black text-primary text-base">{selectedProduct?.name}</span>
                                  <span className="text-[10px] font-bold text-muted-foreground">SKU: {selectedProduct?.sku}</span>
                              </div>
                              <div className="flex flex-col text-right">
                                  <span className="text-[9px] font-black text-muted-foreground uppercase">Cantidad</span>
                                  <span className="font-black text-accent text-2xl">{form.getValues('quantity')} {form.getValues('unit')}</span>
                              </div>
                          </div>

                          <Separator className="bg-primary/10" />

                          <div className="grid grid-cols-2 gap-4">
                              <div className="flex flex-col">
                                  <span className="text-[9px] font-black text-muted-foreground uppercase">Destino / Solicitante</span>
                                  <span className="font-black text-primary uppercase">{form.getValues('actor')}</span>
                              </div>
                              <div className="flex flex-col text-right">
                                  <span className="text-[9px] font-black text-muted-foreground uppercase">Vehículo / Unidad</span>
                                  <span className="font-black text-primary uppercase">{form.getValues('vehicle') || 'N/A'}</span>
                              </div>
                          </div>
                      </div>

                      {form.getValues('observations') && (
                          <div className="bg-amber-50/50 border border-amber-100 p-3 rounded-lg">
                              <span className="text-[9px] font-black text-amber-800 uppercase block mb-1">Observaciones</span>
                              <p className="text-xs italic text-amber-900">"{form.getValues('observations')}"</p>
                          </div>
                      )}
                      
                      <div className="pt-10 grid grid-cols-2 gap-12">
                          <div className="text-center space-y-1">
                              <div className="border-t border-muted-foreground/30 pt-1"></div>
                              <span className="text-[8px] font-black text-muted-foreground uppercase">Firma Almacén</span>
                          </div>
                          <div className="text-center space-y-1">
                              <div className="border-t border-muted-foreground/30 pt-1"></div>
                              <span className="text-[8px] font-black text-muted-foreground uppercase">Firma Recibido</span>
                          </div>
                      </div>
                  </div>
                  <DialogFooter className="p-4 bg-muted/10 border-t flex flex-col sm:flex-row gap-2">
                      <Button variant="ghost" className="w-full sm:w-auto font-black text-[10px] uppercase" onClick={() => setIsPreviewOpen(false)}>Cerrar Vista</Button>
                      <Button onClick={handlePrintFinal} className="w-full sm:w-auto bg-primary font-black text-[10px] uppercase gap-2">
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
