
'use client';

import { useEffect } from 'react';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { addStockOut } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const stockLogSchema = z.object({
  productName: z.string({ required_error: 'Se requiere el nombre del producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  actor: z.string().min(1, 'Se requiere destino.'),
  observations: z.string().optional(),
});

type StockOutFormProps = {
    products: string[];
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={pending}>
      {pending ? 'Registrando stock...' : 'Registrar salida de stock'}
    </Button>
  );
}

export function StockOutForm({ products }: StockOutFormProps) {
  const { toast } = useToast();
  const initialState = { message: '', errors: {}, success: false };
  const [state, dispatch] = useActionState(addStockOut, initialState);
  
  const form = useForm({
    resolver: zodResolver(stockLogSchema),
    defaultValues: {
      productName: '',
      quantity: 1,
      actor: '',
      observations: '',
    },
  });

  useEffect(() => {
    if (state.success) {
      toast({
        title: "Éxito",
        description: state.message,
      });
      form.reset();
    } else if (state.message && !state.success) {
        toast({
            variant: "destructive",
            title: "Error",
            description: state.message,
        });
    }
  }, [state, toast, form]);

  return (
    <Form {...form}>
      <form action={dispatch} className="space-y-6">
        <FormField
          control={form.control}
          name="productName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del producto</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione un producto" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {products.map(product => <SelectItem key={product} value={product}>{product}</SelectItem>)}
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
          name="actor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Destino</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., Línea de montaje 3" {...field} />
              </FormControl>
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
              <FormControl>
                <Textarea placeholder="p. ej., Uso para reparación de vehículo cliente." {...field} />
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
