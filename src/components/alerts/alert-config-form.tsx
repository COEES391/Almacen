
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Product } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Save } from 'lucide-react';

const alertConfigSchema = z.object({
  productName: z.string({ required_error: 'Se requiere el nombre del producto.' }),
  minStock: z.coerce.number().min(0, 'El stock mínimo debe ser 0 o más.'),
  maxStock: z.coerce.number().min(0, 'El stock máximo debe ser 0 o más.'),
});

type AlertConfigFormProps = {
    products: Product[];
}

export function AlertConfigForm({ products }: AlertConfigFormProps) {
  const { toast } = useToast();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const form = useForm({
    resolver: zodResolver(alertConfigSchema),
    defaultValues: {
      productName: '',
      minStock: 0,
      maxStock: 0,
    },
  });

  const onProductChange = (productName: string) => {
    const product = products.find(p => p.name === productName);
    if(product) {
      setSelectedProduct(product);
      form.setValue('productName', productName);
      // You might want to load existing min/max values here if they are saved somewhere
      form.setValue('minStock', 10); // Example default
      form.setValue('maxStock', 100); // Example default
    }
  };

  const onSubmit = (values: z.infer<typeof alertConfigSchema>) => {
    console.log("Saving alert configuration (mock):", values);
    toast({
        title: "Guardado",
        description: `La configuración de alerta para ${values.productName} ha sido guardada.`,
    });
  }

  const totalStock = selectedProduct?.locations.reduce((sum, loc) => sum + loc.quantity, 0) ?? 0;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="productName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del producto</FormLabel>
              <Select onValueChange={onProductChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione un producto" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {products.map(product => <SelectItem key={product.id} value={product.name}>{product.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {selectedProduct && (
            <div className='text-sm text-muted-foreground'>
                Stock actual: {totalStock} unidades en {selectedProduct.locations.length} almacenes.
            </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
            control={form.control}
            name="minStock"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Stock Mínimo</FormLabel>
                <FormControl>
                    <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
            <FormField
            control={form.control}
            name="maxStock"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Stock Máximo</FormLabel>
                <FormControl>
                    <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
        </div>
        
        <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
            <Save className="mr-2 h-4 w-4" />
            Guardar Configuración
        </Button>
      </form>
    </Form>
  );
}
