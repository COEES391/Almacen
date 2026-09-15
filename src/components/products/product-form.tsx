
'use client';
import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Product } from '@/lib/definitions';
import { Save, PlusCircle, Trash2 } from 'lucide-react';
import { useFirestore, setDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { ScrollArea } from '@/components/ui/scroll-area';

const locationSchema = z.object({
  warehouse: z.string().min(1, { message: 'El almacén es obligatorio.' }),
  quantity: z.coerce.number().min(0, 'La cantidad no puede ser negativa.'),
  unit: z.enum(['Pieza', 'Caja', 'Garrafa', 'Cubeta', 'Tambo'], { required_error: 'La unidad es obligatoria.' }),
});

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, { message: 'El nombre es obligatorio.' }),
  sku: z.string().min(1, { message: 'El SKU es obligatorio.' }),
  supplier: z.string().min(1, { message: 'El proveedor es obligatorio.' }),
  imageUrl: z.string().url({ message: 'Por favor, ingrese una URL de imagen válida.' }).optional().or(z.literal('')),
  locations: z.array(locationSchema).min(1, 'Debe haber al menos una ubicación.'),
  minStockThreshold: z.coerce.number().min(0).optional(),
  maxStockThreshold: z.coerce.number().min(0).optional(),
});

type ProductFormProps = {
  product: Product | null;
  onSuccess: () => void;
};

export function ProductForm({ product, onSuccess }: ProductFormProps) {
  const { toast } = useToast();
  const db = useFirestore();

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      id: product?.id || undefined,
      name: product?.name || '',
      sku: product?.sku || '',
      supplier: product?.supplier || '',
      imageUrl: product?.imageUrl || '',
      locations: product?.locations || [{ warehouse: '', quantity: 0, unit: 'Pieza' }],
      minStockThreshold: product?.minStockThreshold || 0,
      maxStockThreshold: product?.maxStockThreshold || 0,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "locations"
  });

  useEffect(() => {
    if (product) {
      form.reset({
        id: product.id,
        name: product.name,
        sku: product.sku,
        supplier: product.supplier,
        imageUrl: product.imageUrl || '',
        locations: product.locations?.length ? product.locations : [{ warehouse: '', quantity: 0, unit: 'Pieza' }],
        minStockThreshold: product.minStockThreshold || 0,
        maxStockThreshold: product.maxStockThreshold || 0,
      });
    } else {
      form.reset({
        id: undefined,
        name: '',
        sku: '',
        supplier: '',
        imageUrl: '',
        locations: [{ warehouse: '', quantity: 0, unit: 'Pieza' }],
        minStockThreshold: 0,
        maxStockThreshold: 0,
      });
    }
  }, [product, form]);

  async function handleSubmit(data: z.infer<typeof productSchema>) {
    if (!db) return;

    const productId = data.id || doc(collection(db, 'inventory_items')).id;
    const docRef = doc(db, 'inventory_items', productId);

    const productData = {
      ...data,
      id: productId,
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString().split('T')[0],
    };

    setDocumentNonBlocking(docRef, productData, { merge: true });

    toast({
      title: 'Producto guardado',
      description: `El producto "${data.name}" se ha guardado correctamente.`,
    });
    
    onSuccess();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-4">
        <ScrollArea className="max-h-[60vh] pr-4 -mr-4">
          <div className="space-y-4 py-2">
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
            
            <div className="space-y-2">
              <FormLabel>Ubicaciones y Stock</FormLabel>
              <div className="space-y-4 pt-1">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex flex-col gap-2 p-3 border rounded-md bg-muted/20">
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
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
                        <div className="grid grid-cols-2 gap-2">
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
                            <FormField
                            control={form.control}
                            name={`locations.${index}.unit`}
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel className="text-xs">Unidad</FormLabel>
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
                        </div>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="w-full mt-1"
                      onClick={() => remove(index)}
                      disabled={fields.length <= 1}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar Ubicación
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 w-full"
                onClick={() => append({ warehouse: '', quantity: 0, unit: 'Pieza' })}
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Agregar Ubicación
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <FormField
                  control={form.control}
                  name="minStockThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Umbral Mínimo</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="maxStockThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Capacidad Máxima</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
          </div>
        </ScrollArea>
        <div className="pt-4 mt-auto border-t">
          <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={form.formState.isSubmitting}>
              <Save className="mr-2 h-4 w-4" />
              {form.formState.isSubmitting ? 'Guardando...' : 'Guardar Producto'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
