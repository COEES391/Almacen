
'use client';
import { useEffect } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { saveProduct } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type { Product } from '@/lib/definitions';
import { Save } from 'lucide-react';

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, { message: 'El nombre es obligatorio.' }),
  sku: z.string().min(1, { message: 'El SKU es obligatorio.' }),
  quantity: z.coerce.number().min(0, 'La cantidad no puede ser negativa.'),
  supplier: z.string().min(1, { message: 'El proveedor es obligatorio.' }),
  warehouse: z.string().min(1, { message: 'El almacén es obligatorio.' }),
  imageUrl: z.string().url({ message: 'Por favor, ingrese una URL de imagen válida.' }).optional().or(z.literal('')),
});

type ProductFormProps = {
  product: Product | null;
  onSuccess: () => void;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      <Save className="mr-2 h-4 w-4" />
      {pending ? 'Guardando...' : 'Guardar Producto'}
    </Button>
  );
}

export function ProductForm({ product, onSuccess }: ProductFormProps) {
  const { toast } = useToast();
  const initialState = { message: '', errors: {}, success: false };
  
  const [state, dispatch] = useFormState(saveProduct, initialState);

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      id: product?.id || undefined,
      name: product?.name || '',
      sku: product?.sku || '',
      quantity: product?.quantity || 0,
      supplier: product?.supplier || '',
      warehouse: product?.warehouse || '',
      imageUrl: product?.imageUrl || '',
    },
  });

  useEffect(() => {
    if (state.success) {
      toast({
        title: 'Éxito',
        description: state.message,
      });
      onSuccess();
    } else if (state.message && !state.success) {
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: state.message,
      });
    }
  }, [state, toast, onSuccess]);
  
  // Update form if product prop changes
  useEffect(() => {
    form.reset({
      id: product?.id || undefined,
      name: product?.name || '',
      sku: product?.sku || '',
      quantity: product?.quantity || 0,
      supplier: product?.supplier || '',
      warehouse: product?.warehouse || '',
      imageUrl: product?.imageUrl || '',
    });
  }, [product, form]);

  return (
    <Form {...form}>
      <form action={dispatch} className="space-y-4">
        {product && <input type="hidden" name="id" value={product.id} />}
        
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del producto</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., Aceite de Motor 5W-30" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="sku"
          render={({ field }) => (
            <FormItem>
              <FormLabel>SKU</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., SYNTH-5W30-5L" {...field} />
              </FormControl>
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
          name="supplier"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Proveedor</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., Lubri-World" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="warehouse"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Almacén</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., Almacén Principal" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL de la imagen</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/imagen.jpg" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <SubmitButton />
      </form>
    </Form>
  );
}
