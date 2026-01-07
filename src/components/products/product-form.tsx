
'use client';
import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { saveProduct } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type { Product } from '@/lib/definitions';
import { Save, PlusCircle, Trash2 } from 'lucide-react';

const locationSchema = z.object({
  warehouse: z.string().min(1, { message: 'El almacén es obligatorio.' }),
  quantity: z.coerce.number().min(0, 'La cantidad no puede ser negativa.'),
});

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, { message: 'El nombre es obligatorio.' }),
  sku: z.string().min(1, { message: 'El SKU es obligatorio.' }),
  supplier: z.string().min(1, { message: 'El proveedor es obligatorio.' }),
  imageUrl: z.string().url({ message: 'Por favor, ingrese una URL de imagen válida.' }).optional().or(z.literal('')),
  locations: z.array(locationSchema).min(1, 'Debe haber al menos una ubicación.'),
});

type ProductFormProps = {
  product: Product | null;
  onSuccess: () => void;
};

export function ProductForm({ product, onSuccess }: ProductFormProps) {
  const { toast } = useToast();
  const [formState, setFormState] = useState<{message: string, success?: boolean}>({message: ''});

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      id: product?.id || undefined,
      name: product?.name || '',
      sku: product?.sku || '',
      supplier: product?.supplier || '',
      imageUrl: product?.imageUrl || '',
      locations: product?.locations || [{ warehouse: '', quantity: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "locations"
  });

  useEffect(() => {
    if (formState.success) {
      toast({
        title: 'Éxito',
        description: formState.message,
      });
      onSuccess();
    } else if (formState.message && !formState.success) {
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: formState.message,
      });
    }
  }, [formState, toast, onSuccess]);
  
  useEffect(() => {
    form.reset({
      id: product?.id || undefined,
      name: product?.name || '',
      sku: product?.sku || '',
      supplier: product?.supplier || '',
      imageUrl: product?.imageUrl || '',
      locations: product?.locations?.length ? product.locations : [{ warehouse: '', quantity: 0 }],
    });
  }, [product, form]);

  async function handleSubmit(data: z.infer<typeof productSchema>) {
    const formData = new FormData();
    formData.append('id', data.id || '');
    formData.append('name', data.name);
    formData.append('sku', data.sku);
    formData.append('supplier', data.supplier);
    formData.append('imageUrl', data.imageUrl || '');
    formData.append('locations', JSON.stringify(data.locations));

    const result = await saveProduct(formData);
    setFormState(result);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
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
        
        <div>
          <FormLabel>Ubicaciones</FormLabel>
          <div className="space-y-4 pt-2">
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-end gap-2 p-2 border rounded-md">
                <div className='flex-1 grid grid-cols-2 gap-2'>
                    <FormField
                    control={form.control}
                    name={`locations.${index}.warehouse`}
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel className="text-xs">Almacén</FormLabel>
                        <FormControl>
                            <Input placeholder="p. ej., Almacén Principal" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name={`locations.${index}.quantity`}
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel className="text-xs">Cantidad</FormLabel>
                        <FormControl>
                            <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => append({ warehouse: '', quantity: 0 })}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Agregar Ubicación
          </Button>
           {form.formState.errors.locations && <p className="text-sm font-medium text-destructive mt-2">{form.formState.errors.locations.message}</p>}
        </div>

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
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            <Save className="mr-2 h-4 w-4" />
            {form.formState.isSubmitting ? 'Guardando...' : 'Guardar Producto'}
        </Button>
      </form>
    </Form>
  );
}
