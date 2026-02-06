
'use client';

import { useEffect, useRef } from 'react';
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import type { Product } from '@/lib/definitions';
import { Barcode, PackageSearch, Printer } from 'lucide-react';

const stockLogSchema = z.object({
  skuSearch: z.string().optional(),
  productName: z.string({ required_error: 'Se requiere el nombre del producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  actor: z.string().min(1, 'Se requiere destino.'),
  observations: z.string().optional(),
});

type StockOutFormProps = {
    products: Product[];
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90" disabled={pending}>
      {pending ? 'Registrando stock...' : 'Registrar salida de stock'}
    </Button>
  );
}

export function StockOutForm({ products }: StockOutFormProps) {
  const { toast } = useToast();
  const skuInputRef = useRef<HTMLInputElement>(null);
  const initialState = { message: '', errors: {}, success: false };
  const [state, dispatch] = useActionState(addStockOut, initialState);
  
  const form = useForm<z.infer<typeof stockLogSchema>>({
    resolver: zodResolver(stockLogSchema),
    defaultValues: {
      skuSearch: '',
      productName: '',
      quantity: 1,
      actor: '',
      observations: '',
    },
  });

  const skuValue = form.watch('skuSearch');
  useEffect(() => {
    if (skuValue) {
      const matchedProduct = products.find(p => p.sku.toLowerCase() === skuValue.toLowerCase());
      if (matchedProduct) {
        form.setValue('productName', matchedProduct.name);
        toast({
          title: "Producto detectado",
          description: `Se ha seleccionado: ${matchedProduct.name}`,
        });
      }
    }
  }, [skuValue, products, form, toast]);

  useEffect(() => {
    if (state.success) {
      toast({
        title: "Éxito",
        description: state.message,
      });
      form.reset();
      skuInputRef.current?.focus();
    } else if (state.message && !state.success) {
        toast({
            variant: "destructive",
            title: "Error",
            description: state.message,
        });
    }
  }, [state, toast, form]);

  const handlePrintTicket = () => {
    const values = form.getValues();
    if (!values.productName) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Por favor, seleccione un producto antes de imprimir.",
      });
      return;
    }

    const product = products.find(p => p.name === values.productName);
    
    const printWindow = window.open('', '_blank', 'width=600,height=600');
    
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Ticket de Salida - Lubricantes Automotrices de Toluca</title>
            <style>
              body { font-family: 'Courier New', Courier, monospace; padding: 20px; color: #000; line-height: 1.4; max-width: 300px; margin: 0 auto; }
              .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 10px; margin-bottom: 15px; }
              .header h1 { margin: 0; font-size: 14px; text-transform: uppercase; }
              .header p { margin: 3px 0 0; font-size: 11px; }
              .details { margin-bottom: 25px; font-size: 11px; }
              .details-row { margin-bottom: 8px; }
              .label { font-weight: bold; }
              .signature { margin-top: 60px; border-top: 1px solid #000; width: 80%; margin-left: auto; margin-right: auto; text-align: center; font-size: 10px; padding-top: 5px; }
              .footer { margin-top: 30px; text-align: center; font-size: 9px; color: #666; border-top: 1px dashed #ccc; padding-top: 10px; }
              @media print {
                body { padding: 0; width: 100%; }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Lubricantes Automotrices de Toluca</h1>
              <p>COMPROBANTE DE SALIDA</p>
              <p>${new Date().toLocaleString()}</p>
            </div>
            <div class="details">
              <div class="details-row"><span class="label">PRODUCTO:</span><br/>${values.productName}</div>
              <div class="details-row"><span class="label">SKU:</span> ${product?.sku || 'N/A'}</div>
              <div class="details-row"><span class="label">CANTIDAD:</span> ${values.quantity}</div>
              <div class="details-row"><span class="label">DESTINO:</span> ${values.actor}</div>
              <div class="details-row"><span class="label">OBSERVACIONES:</span><br/>${values.observations || '-'}</div>
            </div>
            
            <div class="signature">
              FIRMA DE RECIBIDO
            </div>

            <div class="footer">
              <p>StokTrack Pro - Gestión de Inventarios</p>
            </div>
            <script>
              window.onload = function() {
                window.print();
                setTimeout(function() { window.close(); }, 500);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <Form {...form}>
      <form action={dispatch} className="space-y-6">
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
                        placeholder="Escanee o escriba SKU..." 
                        className="bg-background"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                            }
                        }}
                    />
                  </FormControl>
                  <FormDescription>
                    Selección automática por escáner.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="productName"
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
                        <SelectItem key={product.id} value={product.name}>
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
                    <Input placeholder="p. ej., Taller Central" {...field} />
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
                <Textarea placeholder="Detalles adicionales..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex gap-4">
          <SubmitButton />
          <Button 
            type="button" 
            variant="outline" 
            onClick={handlePrintTicket}
            className="flex gap-2"
          >
            <Printer className="h-4 w-4" />
            Imprimir Ticket
          </Button>
        </div>
      </form>
    </Form>
  );
}
