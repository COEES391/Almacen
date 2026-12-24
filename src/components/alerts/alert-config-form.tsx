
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
import { Save, Info, Package } from 'lucide-react';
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
        title: "Umbrales actualizados",
        description: `Se han configurado los niveles para ${selectedProduct.name}.`,
    });
  }

  const totalStock = selectedProduct?.locations.reduce((sum, loc) => sum + loc.quantity, 0) ?? 0;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="productId"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[10px] font-black uppercase text-muted-foreground">Seleccionar Producto</FormLabel>
              <Select onValueChange={onProductChange} value={field.value}>
                <FormControl>
                  <SelectTrigger className="h-9 border-primary/20 text-xs">
                    <SelectValue placeholder="Elija un insumo..." />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="max-h-[300px]">
                  {products.map(product => (
                    <SelectItem key={product.id} value={product.id} className="text-xs">
                      {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage className="text-[10px]" />
            </FormItem>
          )}
        />

        {selectedProduct ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-1 duration-300">
                <div className='bg-primary/5 p-3 rounded-xl border border-primary/10 flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                        <div className="bg-white p-1.5 rounded-lg shadow-sm">
                            <Package className='h-4 w-4 text-primary' />
                        </div>
                        <div>
                            <p className="text-[8px] font-black text-muted-foreground uppercase leading-none mb-1">Existencia Total</p>
                            <p className="text-sm font-black text-primary leading-none">{totalStock} <span className="text-[10px] opacity-60">unid.</span></p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-[8px] font-black text-muted-foreground uppercase leading-none mb-1">Bodegas</p>
                        <p className="text-[10px] font-bold text-primary">{selectedProduct.locations.length}</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <FormField
                    control={form.control}
                    name="minStock"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase text-muted-foreground">Mínimo (Alerta)</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} className="h-9 border-primary/20 text-xs font-bold" />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="maxStock"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-[10px] font-black uppercase text-muted-foreground">Máximo (Tope)</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} className="h-9 border-primary/20 text-xs font-bold" />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                        </FormItem>
                    )}
                    />
                </div>
                
                <Button type="submit" className="w-full bg-[#6a1b31] hover:bg-[#6a1b31]/90 text-white h-10 font-black text-[10px] uppercase shadow-md mt-2">
                    <Save className="mr-2 h-3.5 w-3.5" />
                    Actualizar Umbrales
                </Button>
            </div>
        ) : (
            <div className="py-12 flex flex-col items-center justify-center border-2 border-dashed rounded-2xl opacity-30">
                <Info className="h-8 w-8 mb-2" />
                <p className="text-[9px] font-black uppercase tracking-widest">Seleccione un producto para configurar</p>
            </div>
        )}
      </form>
    </Form>
  );
}
