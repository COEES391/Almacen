
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Product } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Save, Info } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';

const alertConfigSchema = z.object({
  productId: z.string({ required_error: 'Se requiere el nombre del producto.' }),
  minStock: z.coerce.number().min(0, 'El stock mínimo debe ser 0 o más.'),
  maxStock: z.coerce.number().min(0, 'El stock máximo debe ser 0 o más.'),
});

type AlertConfigFormProps = {
    products: Product[];
}

export function AlertConfigForm({ products }: AlertConfigFormProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const form = useForm<z.infer<typeof alertConfigSchema>>({
    resolver: zodResolver(alertConfigSchema),
    defaultValues: {
      productId: '',
      minStock: 0,
      maxStock: 0,
    },
  });

  const onProductChange = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if(product) {
      setSelectedProduct(product);
      form.setValue('productId', productId);
      form.setValue('minStock', product.minStockThreshold || 10);
      form.setValue('maxStock', product.maxStockThreshold || 100);
    }
  };

  const onSubmit = (values: z.infer<typeof alertConfigSchema>) => {
    if (!db || !selectedProduct) return;

    const productRef = doc(db, 'inventory_items', selectedProduct.id);
    updateDocumentNonBlocking(productRef, {
        minStockThreshold: values.minStock,
        maxStockThreshold: values.maxStock,
        updatedAt: new Date().toISOString()
    });

    toast({
        title: "Configuración Guardada",
        description: `Alertas actualizadas para ${selectedProduct.name}.`,
    });
  }

  const totalStock = selectedProduct?.locations.reduce((sum, loc) => sum + loc.quantity, 0) ?? 0;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="productId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Producto para monitorear</FormLabel>
              <Select onValueChange={onProductChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione un producto" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {products.map(product => <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {selectedProduct && (
            <div className="space-y-6 animate-in fade-in slide-in-from-top-2">
                <div className='bg-muted/40 p-4 rounded-lg border border-primary/10'>
                    <div className='flex items-center gap-2 text-sm font-bold text-primary mb-2'>
                    <Info className='h-4 w-4' />
                    Estado Actual: {totalStock} unidades
                    </div>
                    <div className='text-xs text-muted-foreground'>
                        Ubicado en {selectedProduct.locations.length} almacén(es).
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                    control={form.control}
                    name="minStock"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Umbral Mínimo (Alerta Crítica)</FormLabel>
                        <FormControl>
                            <Input type="number" {...field} />
                        </FormControl>
                        <FormDescription>Activa alertas cuando el stock baje de este nivel.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="maxStock"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Capacidad Máxima (Sobrestock)</FormLabel>
                        <FormControl>
                            <Input type="number" {...field} />
                        </FormControl>
                        <FormDescription>Ayuda a evitar compras excesivas.</FormDescription>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                
                <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                    <Save className="mr-2 h-4 w-4" />
                    Guardar Configuración de Alertas
                </Button>
            </div>
        )}
      </form>
    </Form>
  );
}
