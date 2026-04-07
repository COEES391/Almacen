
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
import { Barcode, PackageSearch, Printer, Car, Hash, CircleDollarSign, Loader2 } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';

const stockLogSchema = z.object({
  skuSearch: z.string().optional(),
  productId: z.string({ required_error: 'Se requiere seleccionar un producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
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
    if (skuValue) {
      const matchedProduct = products.find(p => p.sku.toLowerCase() === skuValue.toLowerCase());
      if (matchedProduct) {
        form.setValue('productId', matchedProduct.id);
        if (matchedProduct.locations.length > 0) {
            form.setValue('warehouse', matchedProduct.locations[0].warehouse);
        }
      }
    }
  }, [skuValue, products, form]);

  const selectedProductId = form.watch('productId');
  const selectedProduct = products.find(p => p.id === selectedProductId);

  async function onSubmit(values: z.infer<typeof stockLogSchema>) {
    if (!db || !selectedProduct) return;
    
    // Validar stock disponible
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
        });

        toast({
            title: "Salida registrada",
            description: `Se han retirado ${values.quantity} unidades de ${selectedProduct.name}.`,
        });

        form.reset({
            skuSearch: '',
            productId: '',
            quantity: 1,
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

  const handlePrintOrder = () => {
    const values = form.getValues();
    if (!selectedProduct) {
      toast({ variant: "destructive", title: "Error", description: "Seleccione un producto primero." });
      return;
    }
    
    // Codificación segura para URL
    const jsonString = JSON.stringify({
        ...values,
        product: selectedProduct.name,
        sku: selectedProduct.sku,
        date: new Date().toISOString()
    });
    
    // Usamos encodeURIComponent antes de btoa para manejar caracteres especiales UTF-8
    // Y luego codificamos el resultado para que sea seguro en la URL
    const ticketData = btoa(encodeURIComponent(jsonString));
    window.open(`/ticket/${encodeURIComponent(ticketData)}`, '_blank');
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
                    <Barcode className="h-4 w-4" />
                    Escanear SKU
                  </FormLabel>
                  <FormControl>
                    <input 
                        {...field} 
                        ref={skuInputRef}
                        placeholder="Escanee SKU..." 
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
                    Producto
                  </FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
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

        <div className="grid gap-6 md:grid-cols-4">
             <FormField
              control={form.control}
              name="warehouse"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Origen</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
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
          <Button type="button" variant="outline" onClick={handlePrintOrder} className="gap-2">
            <Printer className="h-4 w-4" /> Imprimir Orden
          </Button>
        </div>
      </form>
    </Form>
  );
}
