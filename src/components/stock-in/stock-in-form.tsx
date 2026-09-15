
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
import type { Product } from '@/lib/definitions';
import { Barcode, PackageSearch, Loader2, Ruler } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';

const stockLogSchema = z.object({
  skuSearch: z.string().optional(),
  productId: z.string({ required_error: 'Se requiere seleccionar un producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  unit: z.enum(['Pieza', 'Caja', 'Garrafa', 'Cubeta', 'Tambo'], { required_error: 'La unidad es obligatoria.' }),
  actor: z.string().min(1, 'Se requiere el nombre del proveedor.'),
  observations: z.string().optional(),
  warehouse: z.string().min(1, 'Seleccione un almacén.'),
});

type StockInFormProps = {
    products: Product[];
}

export function StockInForm({ products }: StockInFormProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const skuInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<z.infer<typeof stockLogSchema>>({
    resolver: zodResolver(stockLogSchema),
    defaultValues: {
      skuSearch: '',
      productId: '',
      quantity: 1,
      unit: 'Pieza',
      actor: '',
      observations: '',
      warehouse: '',
    },
  });

  const skuValue = form.watch('skuSearch');
  useEffect(() => {
    if (skuValue) {
      const matchedProduct = products.find(p => p.sku.toLowerCase() === skuValue.toLowerCase());
      if (matchedProduct) {
        form.setValue('productId', matchedProduct.id);
        if (matchedProduct.locations.length > 0) {
            form.setValue('warehouse', matchedProduct.locations[0].warehouse);
            form.setValue('unit', matchedProduct.locations[0].unit);
        }
        toast({
          title: "Producto detectado",
          description: `Se ha seleccionado: ${matchedProduct.name}`,
        });
      }
    }
  }, [skuValue, products, form, toast]);

  const selectedProductId = form.watch('productId');
  const selectedProduct = products.find(p => p.id === selectedProductId);

  async function onSubmit(values: z.infer<typeof stockLogSchema>) {
    if (!db || !selectedProduct) return;
    setIsSubmitting(true);

    try {
        const productRef = doc(db, 'inventory_items', selectedProduct.id);
        
        // Actualizamos el stock en la ubicación específica
        let warehouseFound = false;
        const updatedLocations = selectedProduct.locations.map(loc => {
            if (loc.warehouse === values.warehouse) {
                warehouseFound = true;
                return { ...loc, quantity: loc.quantity + values.quantity, unit: values.unit };
            }
            return loc;
        });

        // Si el almacén no existía, lo agregamos
        if (!warehouseFound) {
            updatedLocations.push({ warehouse: values.warehouse, quantity: values.quantity, unit: values.unit });
        }

        // Actualización no bloqueante en Firestore
        updateDocumentNonBlocking(productRef, {
            locations: updatedLocations,
            updatedAt: new Date().toISOString()
        });

        // Registrar el log del movimiento
        const logsRef = collection(db, 'stock_logs');
        addDocumentNonBlocking(logsRef, {
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            sku: selectedProduct.sku,
            type: 'in',
            quantity: values.quantity,
            unit: values.unit,
            date: new Date().toISOString(),
            actor: values.actor,
            observations: values.observations,
            warehouse: values.warehouse
        });

        toast({
            title: "Stock registrado",
            description: `Se han añadido ${values.quantity} ${values.unit}(s) a ${selectedProduct.name}.`,
        });

        form.reset({
            skuSearch: '',
            productId: '',
            quantity: 1,
            unit: 'Pieza',
            actor: '',
            observations: '',
            warehouse: '',
        });
        skuInputRef.current?.focus();
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "No se pudo actualizar el inventario.",
        });
    } finally {
        setIsSubmitting(false);
    }
  }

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
                    <Input 
                        {...field} 
                        ref={skuInputRef}
                        placeholder="Escanee o escriba el SKU..." 
                        className="bg-background"
                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                    />
                  </FormControl>
                  <FormDescription>Selección rápida por código.</FormDescription>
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

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <FormField
              control={form.control}
              name="warehouse"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Almacén de Destino</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione almacén" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {selectedProduct?.locations.map(loc => (
                        <SelectItem key={loc.warehouse} value={loc.warehouse}>{loc.warehouse}</SelectItem>
                      )) || <SelectItem value="Principal">Almacén Principal</SelectItem>}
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
                  <FormLabel>Cantidad</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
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
              name="actor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Proveedor</FormLabel>
                  <FormControl>
                    <Input placeholder="p. ej., Lubricantes Toluca" {...field} />
                  </FormControl>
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
              <FormLabel>Observaciones</FormLabel>
              <FormControl>
                <Textarea placeholder="Notas adicionales..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={isSubmitting}>
            {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Procesando...</> : 'Registrar entrada de stock'}
        </Button>
      </form>
    </Form>
  );
}
