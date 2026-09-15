
'use client';

import { useEffect, useRef, useState } from 'react';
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
import { Barcode, PackageSearch, Printer, Car, Hash, CircleDollarSign, Loader2, FileText, CheckCircle2, Search, Ruler } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Logo } from "@/components/icons";
import { Separator } from "@/components/ui/separator";

const stockLogSchema = z.object({
  skuSearch: z.string().optional(),
  productId: z.string({ required_error: 'Se requiere seleccionar un producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  unit: z.enum(['Pieza', 'Caja', 'Garrafa', 'Cubeta', 'Tambo'], { required_error: 'La unidad es obligatoria.' }),
  actor: z.string().min(1, 'Se requiere destino.'),
  observations: z.string().optional(),
  vehicle: z.string().optional(),
  orderNumber: z.string().optional(),
  unitPrice: z.coerce.number().optional(),
  totalPrice: z.coerce.number().optional(),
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
      orderNumber: '',
      unitPrice: 0,
      totalPrice: 0,
      warehouse: '',
    },
  });

  useEffect(() => {
    form.setValue('orderNumber', getNextOrderNumber());
  }, [logs]);

  const quantity = form.watch('quantity');
  const unitPrice = form.watch('unitPrice');
  useEffect(() => {
    if (quantity && unitPrice) form.setValue('totalPrice', quantity * unitPrice);
  }, [quantity, unitPrice, form]);

  const skuValue = form.watch('skuSearch');
  useEffect(() => {
    if (skuValue && skuValue.length >= 3) {
      const matchedProduct = products.find(p => 
        p.sku.toLowerCase() === skuValue.toLowerCase() || 
        p.name.toLowerCase().includes(skuValue.toLowerCase())
      );
      
      if (matchedProduct) {
        form.setValue('productId', matchedProduct.id);
        if (matchedProduct.locations.length > 0) {
            form.setValue('warehouse', matchedProduct.locations[0].warehouse);
            form.setValue('unit', matchedProduct.locations[0].unit);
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
            description: `Solo hay ${sourceLoc?.quantity || 0} unidades disponibles en este almacén.`,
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
            ...values,
            productName: selectedProduct.name,
            type: 'out',
            date: new Date().toISOString(),
            sku: selectedProduct.sku,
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
            unitPrice: 0,
            totalPrice: 0,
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
                <FormItem className="bg-muted/30 p-4 rounded-lg border-2 border-dashed border-primary/20">
                  <FormLabel className="flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    Buscar por SKU o Nombre
                  </FormLabel>
                  <FormControl>
                    <input 
                        {...field} 
                        ref={skuInputRef}
                        placeholder="Escriba SKU o nombre..." 
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                    />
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
                  <FormLabel className="flex items-center gap-2">
                    <PackageSearch className="h-4 w-4" />
                    Producto seleccionado
                  </FormLabel>
                  <Select onValueChange={(val) => {
                      field.onChange(val);
                      const prod = products.find(p => p.id === val);
                      if (prod && prod.locations.length > 0) {
                          form.setValue('warehouse', prod.locations[0].warehouse);
                          form.setValue('unit', prod.locations[0].unit);
                      }
                  }} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione producto" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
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

        <div className="grid gap-6 md:grid-cols-2">
            <FormField
              control={form.control}
              name="orderNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2"><Hash className="h-4 w-4" />Nº de Orden</FormLabel>
                  <FormControl><Input {...field} readOnly className="bg-muted font-bold" /></FormControl>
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
                  <FormControl><Input placeholder="p. ej., Camión #01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <div className="grid gap-6 md:grid-cols-5">
             <FormField
              control={form.control}
              name="warehouse"
              render={({ field }) => (
                <FormItem className="col-span-2 md:col-span-1">
                  <FormLabel>Origen</FormLabel>
                  <Select onValueChange={(val) => {
                      field.onChange(val);
                      const loc = selectedProduct?.locations.find(l => l.warehouse === val);
                      if (loc) form.setValue('unit', loc.unit);
                  }} value={field.value}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Origen" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {selectedProduct?.locations.map(loc => (
                        <SelectItem key={loc.warehouse} value={loc.warehouse}>{loc.warehouse} ({loc.quantity})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cant.</FormLabel>
                  <FormControl><Input type="number" {...field} /></FormControl>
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
                        <SelectTrigger>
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
              name="unitPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precio U.</FormLabel>
                  <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="totalPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total $</FormLabel>
                  <FormControl><Input readOnly className="bg-muted" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <FormField
          control={form.control}
          name="actor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Destino / Solicitante</FormLabel>
              <FormControl><Input placeholder="p. ej., Taller Central" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="observations"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Observaciones</FormLabel>
              <FormControl><Textarea placeholder="Notas adicionales..." {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex flex-col sm:flex-row gap-4">
          <Button type="submit" className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90" disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Registrando...</> : 'Registrar salida'}
          </Button>
          <Button type="button" variant="outline" onClick={handleOpenPreview} className="gap-2">
            <Printer className="h-4 w-4" /> Vista Previa
          </Button>
        </div>

        {/* Dialog de Vista Previa */}
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="border-b pb-4">
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-primary" />
                        Vista Previa de Orden de Salida
                    </DialogTitle>
                    <DialogDescription>
                        Revise los datos antes de generar el documento oficial de despacho.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-6 space-y-6">
                    <div className="flex flex-col items-center text-center space-y-2">
                        <Logo className="h-12 w-12 text-primary" />
                        <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Lubricantes Automotrices de Toluca</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs">
                        <div className="space-y-1">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Número de Orden</p>
                            <p className="font-mono text-sm font-bold bg-muted p-1 px-2 rounded w-fit">{form.getValues('orderNumber')}</p>
                        </div>
                        <div className="space-y-1 text-right">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Fecha de Emisión</p>
                            <p className="font-medium">{new Date().toLocaleString()}</p>
                        </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-2 gap-6 bg-muted/20 p-4 rounded-lg">
                        <div className="space-y-1">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Producto</p>
                            <p className="font-bold text-md">{selectedProduct?.name}</p>
                            <p className="text-xs text-muted-foreground font-mono">SKU: {selectedProduct?.sku}</p>
                        </div>
                        <div className="space-y-1 text-right">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Cantidad Solicitada</p>
                            <p className="text-3xl font-black text-primary">{form.getValues('quantity')} {form.getValues('unit')}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="space-y-1">
                            <p className="text-muted-foreground uppercase font-bold text-[10px] flex items-center gap-1">
                                <Car className="h-3 w-3" /> Vehículo
                            </p>
                            <p className="font-medium">{form.getValues('vehicle') || 'No especificado'}</p>
                        </div>
                        <div className="space-y-1 text-right">
                            <p className="text-muted-foreground uppercase font-bold text-[10px]">Destino / Área</p>
                            <p className="font-medium uppercase">{form.getValues('actor') || 'No especificado'}</p>
                        </div>
                    </div>

                    {form.getValues('observations') && (
                        <div className="bg-amber-50 p-3 rounded border border-amber-100 italic text-sm text-amber-900">
                            "{form.getValues('observations')}"
                        </div>
                    )}

                    <div className="pt-8 grid grid-cols-2 gap-8 text-center">
                        <div className="space-y-1">
                            <div className="border-t border-muted-foreground/30 pt-1"></div>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Firma Almacén</p>
                        </div>
                        <div className="space-y-1">
                            <div className="border-t border-muted-foreground/30 pt-1"></div>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Firma Recibido</p>
                        </div>
                    </div>
                </div>

                <DialogFooter className="border-t pt-4">
                    <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>
                        Cerrar Vista
                    </Button>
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
