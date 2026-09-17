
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import type { Product, StockLog } from '@/lib/definitions';
import { Barcode, PackageSearch, Printer, Car, Loader2, FileText, CheckCircle2, Ruler, Warehouse } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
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
  
  // Cálculo de todas las bodegas únicas registradas en los productos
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

  async function onSubmit(values: z.infer<typeof stockLogSchema>) {
    if (!db || !selectedProduct) return;
    
    const sourceLoc = selectedProduct.locations.find(l => l.warehouse === values.warehouse);
    if (!sourceLoc || sourceLoc.quantity < values.quantity) {
        toast({
            variant: "destructive",
            title: "Stock insuficiente",
            description: `Solo hay ${sourceLoc?.quantity || 0} unidades disponibles de ${selectedProduct.name} en ${values.warehouse}.`,
        });
        return;
    }

    setIsSubmitting(true);

    try {
        const productRef = doc(db, 'inventory_items', selectedProduct.id);
        const updatedLocations = selectedProduct.locations.map(loc => {
            if (loc.warehouse === values.warehouse) {
                return { ...loc, quantity: loc.quantity - values.quantity };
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
            quantity: values.quantity,
            unit: values.unit,
            date: new Date().toISOString(),
            actor: values.actor,
            observations: values.observations,
            vehicle: values.vehicle,
            orderNumber: values.orderNumber || getNextOrderNumber(),
            warehouse: values.warehouse
        });

        toast({
            title: "Salida registrada",
            description: `Se han retirado ${values.quantity} ${values.unit}(s) de ${selectedProduct.name}.`,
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
        skuInputRef.current?.focus();
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo procesar la salida." });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleOpenPreview = () => {
    if (!selectedProduct) {
      toast({ variant: "destructive", title: "Error", description: "Seleccione un producto para previsualizar." });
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
            <FormField
              control={form.control}
              name="skuSearch"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Escanear SKU o escribir nombre</FormLabel>
                  <FormControl>
                    <Input 
                        {...field} 
                        ref={skuInputRef}
                        placeholder="Busque por SKU o nombre de producto..." 
                        className="h-11 border-primary/20 focus-visible:ring-primary"
                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                    />
                  </FormControl>
                  <FormDescription>Detección inteligente de insumos.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="productId"
              render={({ field }) => (
                <FormItem className="flex flex-col justify-end">
                  <FormLabel className="flex items-center gap-2">
                    <PackageSearch className="h-4 w-4" />
                    Producto confirmado
                  </FormLabel>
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
                      <SelectTrigger className="h-11 border-primary/20">
                        <SelectValue placeholder="Seleccione producto" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-[400px] overflow-y-auto">
                      {products.map(product => (
                        <SelectItem key={product.id} value={product.id}>
                            {product.name} ({product.sku})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <div className="grid gap-6 md:grid-cols-3">
            <FormField
              control={form.control}
              name="actor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Destino / Solicitante</FormLabel>
                  <FormControl><Input placeholder="p. ej., Taller MEC-1" {...field} className="h-11 border-primary/20" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="vehicle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2"><Car className="h-4 w-4" />Vehículo</FormLabel>
                  <FormControl><Input placeholder="p. ej., Placas ABC-123" {...field} className="h-11 border-primary/20" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="warehouse"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2"><Warehouse className="h-4 w-4" /> Almacén de Origen</FormLabel>
                  <Select onValueChange={(val) => {
                      field.onChange(val);
                      const loc = selectedProduct?.locations.find(l => l.warehouse === val);
                      if (loc) form.setValue('unit', loc.unit);
                  }} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-11 border-primary/20">
                        <SelectValue placeholder="Seleccione origen..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-[300px] overflow-y-auto">
                      {allRegisteredWarehouses.map(w => {
                        const productInLoc = selectedProduct?.locations.find(l => l.warehouse === w);
                        return (
                          <SelectItem key={w} value={w}>
                            {w} {productInLoc ? `(${productInLoc.quantity} ${productInLoc.unit})` : '(0 unidades)'}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <div className="grid gap-6 md:grid-cols-3">
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cantidad a retirar</FormLabel>
                  <FormControl><Input type="number" {...field} className="h-11 border-primary/20" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2"><Ruler className="h-3 w-3" /> Unidad</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                        <SelectTrigger className="h-11 border-primary/20">
                            <SelectValue placeholder="Unidad" />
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
                <FormItem>
                  <FormLabel>Número de Folio</FormLabel>
                  <FormControl><Input placeholder="Generado automáticamente" {...field} className="h-11 border-primary/20" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <FormField
          control={form.control}
          name="observations"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Observaciones adicionales</FormLabel>
              <FormControl><Textarea className="resize-none border-primary/20" placeholder="Uso interno, mantenimiento preventivo..." {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-col md:flex-row gap-4">
          <Button type="submit" className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90 h-12 text-lg font-headline" disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Procesando...</> : 'Registrar despacho'}
          </Button>
          <Button type="button" variant="outline" onClick={handleOpenPreview} className="gap-2 h-12 border-primary/20">
            <Printer className="h-4 w-4" /> Previsualizar Orden
          </Button>
        </div>

        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="border-b pb-4">
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-primary" />
                        Vista Previa de Despacho
                    </DialogTitle>
                    <DialogDescription>
                        Confirme los datos antes de imprimir la orden oficial de LUBATOL.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-2 space-y-6">
                    <div className="flex flex-col items-center text-center space-y-1">
                        <Logo className="h-10 w-10 text-primary" />
                        <h2 className="font-headline text-lg uppercase">Lubricantes Automotrices de Toluca</h2>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Orden de Salida de Almacén</p>
                    </div>

                    <div className="grid grid-cols-2 gap-8 bg-muted/30 p-4 rounded-lg">
                        <div className="space-y-1">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Producto / Insumo</p>
                            <p className="font-bold text-sm">{selectedProduct?.name}</p>
                            <p className="text-xs text-muted-foreground font-mono">SKU: {selectedProduct?.sku}</p>
                        </div>
                        <div className="space-y-1 text-right">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Cantidad Total</p>
                            <p className="text-2xl font-black text-primary">{form.getValues('quantity')} {form.getValues('unit')}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-xs">
                        <div className="space-y-1">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Destino</p>
                            <p className="font-medium">{form.getValues('actor')}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Vehículo</p>
                            <p className="font-medium">{form.getValues('vehicle') || 'N/A'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Folio</p>
                            <p className="font-medium">{form.getValues('orderNumber') || 'AUTO'}</p>
                        </div>
                    </div>

                    <Separator />

                    <div className="pt-8 grid grid-cols-2 gap-12 text-center pb-4">
                        <div className="space-y-1">
                            <div className="border-t border-muted-foreground/30 pt-1"></div>
                            <p className="text-[9px] uppercase font-bold text-muted-foreground">Responsable Almacén</p>
                        </div>
                        <div className="space-y-1">
                            <div className="border-t border-muted-foreground/30 pt-1"></div>
                            <p className="text-[9px] uppercase font-bold text-muted-foreground">Firma Recibido</p>
                        </div>
                    </div>
                </div>

                <DialogFooter className="border-t pt-4">
                    <Button variant="ghost" onClick={() => setIsPreviewOpen(false)}>Cancelar</Button>
                    <Button onClick={handlePrintFinal} className="gap-2 bg-primary">
                        <CheckCircle2 className="h-4 w-4" />
                        Confirmar e Imprimir
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </form>
    </Form>
  );
}
