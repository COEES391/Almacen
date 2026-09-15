
'use client';
import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Save, Plus, Trash2 } from 'lucide-react';
import type { Product } from '@/lib/definitions';
import { useFirestore, setDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { ScrollArea } from '@/components/ui/scroll-area';

const locationSchema = z.object({
  warehouse: z.string().min(1, 'El nombre del almacén es obligatorio.'),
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
      locations: product?.locations?.length ? product.locations : [{ warehouse: '', quantity: 0, unit: 'Pieza' }],
      minStockThreshold: product?.minStockThreshold || 0,
      maxStockThreshold: product?.maxStockThreshold || 0,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'locations',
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
    form.reset(); // Limpiar el formulario tras éxito
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col h-[70vh]">
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4 py-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del producto</FormLabel>
                  <FormControl>
                    <Input placeholder="p. ej., Aceite 5W-30 Sintético" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl>
                        <Input placeholder="p. ej., SYNTH-001" {...field} />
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
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <FormLabel>Ubicaciones y Unidades</FormLabel>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[10px] uppercase font-bold"
                    onClick={() => append({ warehouse: '', quantity: 0, unit: 'Pieza' })}
                >
                    <Plus className="mr-1 h-3 w-3" /> Añadir Bodega
                </Button>
              </div>
              <div className="space-y-3 pt-1">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex flex-col gap-2 p-3 border rounded-md bg-muted/10 relative">
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                        <FormField
                        control={form.control}
                        name={`locations.${index}.warehouse`}
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel className="text-[10px] uppercase font-black text-muted-foreground">Almacén</FormLabel>
                            <FormControl>
                                <Input placeholder="Nombre bodega" {...field} className="h-8 text-xs" />
                            </FormControl>
                            </FormItem>
                        )}
                        />
                        <div className="grid grid-cols-2 gap-2">
                            <FormField
                            control={form.control}
                            name={`locations.${index}.quantity`}
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel className="text-[10px] uppercase font-black text-muted-foreground">Stock</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} className="h-8 text-xs" />
                                </FormControl>
                                </FormItem>
                            )}
                            />
                            <FormField
                            control={form.control}
                            name={`locations.${index}.unit`}
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel className="text-[10px] uppercase font-black text-muted-foreground">Unidad</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger className="h-8 text-xs">
                                            <SelectValue />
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
                                </FormItem>
                            )}
                            />
                        </div>
                    </div>
                    {fields.length > 1 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => remove(index)}
                        >
                            <Trash2 className="h-3 w-3" />
                        </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t pt-4">
                <FormField
                  control={form.control}
                  name="minStockThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mínimo Crítico</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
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
                    </FormItem>
                  )}
                />
            </div>

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Referencia Visual (URL)</FormLabel>
                  <FormControl>
                    <Input placeholder="https://..." {...field} />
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
              {form.formState.isSubmitting ? 'Sincronizando...' : 'Guardar Producto en Nube'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
