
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
import type { Product, StockLog } from '@/lib/definitions';
import { Barcode, PackageSearch, Printer, Car, Hash, CircleDollarSign } from 'lucide-react';

const stockLogSchema = z.object({
  skuSearch: z.string().optional(),
  productName: z.string({ required_error: 'Se requiere el nombre del producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  actor: z.string().min(1, 'Se requiere destino.'),
  observations: z.string().optional(),
  vehicle: z.string().optional(),
  orderNumber: z.string().optional(),
  unitPrice: z.coerce.number().optional(),
  totalPrice: z.coerce.number().optional(),
});

type StockOutFormProps = {
    products: Product[];
    logs: StockLog[];
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90" disabled={pending}>
      {pending ? 'Registrando stock...' : 'Registrar salida de stock'}
    </Button>
  );
}

export function StockOutForm({ products, logs }: StockOutFormProps) {
  const { toast } = useToast();
  const skuInputRef = useRef<HTMLInputElement>(null);
  const initialState = { message: '', errors: {}, success: false };
  const [state, dispatch] = useActionState(addStockOut, initialState);
  
  const getNextOrderNumber = () => {
    const year = new Date().getFullYear();
    const yearPrefix = `${year}-`;
    
    const currentYearOrders = logs
        .filter(log => log.type === 'out' && log.orderNumber?.startsWith(yearPrefix))
        .map(log => {
            const sequenceStr = log.orderNumber?.replace(yearPrefix, '');
            return parseInt(sequenceStr || '0', 10);
        })
        .filter(num => !isNaN(num));

    const lastSequence = currentYearOrders.length > 0 ? Math.max(...currentYearOrders) : 0;
    return `${year}-${lastSequence + 1}`;
  };

  const form = useForm<z.infer<typeof stockLogSchema>>({
    resolver: zodResolver(stockLogSchema),
    defaultValues: {
      skuSearch: '',
      productName: '',
      quantity: 1,
      actor: '',
      observations: '',
      vehicle: '',
      orderNumber: '',
      unitPrice: 0,
      totalPrice: 0,
    },
  });

  useEffect(() => {
    form.setValue('orderNumber', getNextOrderNumber());
  }, [form, logs]);

  const quantity = form.watch('quantity');
  const unitPrice = form.watch('unitPrice');

  useEffect(() => {
    if (quantity && unitPrice) {
      form.setValue('totalPrice', quantity * unitPrice);
    }
  }, [quantity, unitPrice, form]);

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
      form.reset({
        skuSearch: '',
        productName: '',
        quantity: 1,
        actor: '',
        observations: '',
        vehicle: '',
        orderNumber: getNextOrderNumber(),
        unitPrice: 0,
        totalPrice: 0,
      });
      skuInputRef.current?.focus();
    } else if (state.message && !state.success) {
        toast({
            variant: "destructive",
            title: "Error",
            description: state.message,
        });
    }
  }, [state, toast, form]);

  const handlePrintOrder = () => {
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
    
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Orden de Salida - Lubricantes Automotrices de Toluca</title>
            <style>
              body { font-family: 'Arial', sans-serif; padding: 40px; color: #333; line-height: 1.6; max-width: 800px; margin: 0 auto; border: 1px solid #eee; }
              .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 30px; }
              .header h1 { margin: 0; font-size: 24px; text-transform: uppercase; color: #000; }
              .header p { margin: 5px 0 0; font-size: 14px; font-weight: bold; color: #666; }
              .order-meta { display: flex; justify-content: space-between; margin-bottom: 30px; font-size: 13px; }
              .details { margin-bottom: 40px; }
              .details-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
              .details-table th, .details-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
              .details-table th { background-color: #f9f9f9; font-weight: bold; text-transform: uppercase; font-size: 12px; }
              .label { font-weight: bold; text-transform: uppercase; font-size: 11px; color: #555; display: block; margin-bottom: 2px; }
              .info-box { border: 1px solid #ddd; padding: 15px; margin-bottom: 20px; border-radius: 4px; }
              .grid-info { display: grid; grid-template-cols: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
              .signatures { display: flex; justify-content: space-around; margin-top: 80px; gap: 40px; }
              .signature-box { flex: 1; border-top: 1px solid #000; text-align: center; font-size: 11px; padding-top: 8px; text-transform: uppercase; font-weight: bold; }
              .footer { margin-top: 50px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #eee; padding-top: 20px; }
              .price-text { text-align: right; font-family: monospace; }
              @media print {
                body { border: none; padding: 0; }
                .no-print { display: none; }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Lubricantes Automotrices de Toluca</h1>
              <p>ORDEN DE SALIDA DE ALMACÉN</p>
            </div>
            
            <div class="order-meta">
              <div>
                <span class="label">Fecha y Hora de Emisión:</span>
                ${new Date().toLocaleString()}
              </div>
              <div>
                <span class="label">Estado:</span>
                AUTORIZADO
              </div>
            </div>

            <div class="grid-info">
              <div class="info-box">
                <span class="label">Destino / Solicitante:</span>
                <div style="font-size: 14px; font-weight: bold;">${values.actor}</div>
              </div>
              <div class="info-box">
                <span class="label">Número de Orden:</span>
                <div style="font-size: 14px; font-weight: bold;">${values.orderNumber || 'N/A'}</div>
              </div>
            </div>

            <div class="info-box">
              <span class="label">Vehículo / Unidad:</span>
              <div style="font-size: 14px; font-weight: bold;">${values.vehicle || 'N/A'}</div>
            </div>

            <div class="details">
              <table class="details-table">
                <thead>
                  <tr>
                    <th>Descripción del Producto</th>
                    <th>SKU</th>
                    <th style="text-align: center;">Cant.</th>
                    ${values.unitPrice ? '<th>P. Unitario</th>' : ''}
                    ${values.totalPrice ? '<th>Total</th>' : ''}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style="font-weight: bold;">${values.productName}</td>
                    <td>${product?.sku || 'N/A'}</td>
                    <td style="text-align: center; font-weight: bold;">${values.quantity}</td>
                    ${values.unitPrice ? `<td class="price-text">$${Number(values.unitPrice).toFixed(2)}</td>` : ''}
                    ${values.totalPrice ? `<td class="price-text">$${Number(values.totalPrice).toFixed(2)}</td>` : ''}
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="info-box">
              <span class="label">Observaciones Adicionales:</span>
              <div>${values.observations || 'Sin observaciones adicionales registradas.'}</div>
            </div>
            
            <div class="signatures">
              <div class="signature-box">
                Entregado por (Almacén)
              </div>
              <div class="signature-box">
                Autorizado por
              </div>
              <div class="signature-box">
                Recibido por (Firma)
              </div>
            </div>

            <div class="footer">
              <p>Este documento es un comprobante interno de control de inventarios para Lubricantes Automotrices de Toluca.</p>
              <p>StokTrack Pro - Gestión Inteligente de Lubricantes</p>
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
                    <input 
                        {...field} 
                        ref={skuInputRef}
                        placeholder="Escanee o escriba SKU..." 
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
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
              name="orderNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Hash className="h-4 w-4" />
                    Nº de Orden (Correlativo Anual)
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="p. ej., 2024-1" {...field} readOnly className="bg-muted font-bold" />
                  </FormControl>
                  <FormDescription>Asignado automáticamente.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="vehicle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Car className="h-4 w-4" />
                    Vehículo / Unidad
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="p. ej., Camión #01 - Placas ABC-123" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <div className="grid gap-6 md:grid-cols-3">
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
              name="unitPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <CircleDollarSign className="h-4 w-4" />
                    Precio Unitario (Opcional)
                  </FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="totalPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total $</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} readOnly className="bg-muted" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <FormField
          control={form.control}
          name="actor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Destino / Solicitante</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., Taller Central" {...field} />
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
              <FormLabel>Observaciones de Despacho</FormLabel>
              <FormControl>
                <Textarea placeholder="Detalles adicionales sobre la entrega..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex flex-col sm:flex-row gap-4">
          <SubmitButton />
          <Button 
            type="button" 
            variant="outline" 
            onClick={handlePrintOrder}
            className="flex gap-2"
          >
            <Printer className="h-4 w-4" />
            Imprimir Orden de Salida
          </Button>
        </div>
      </form>
    </Form>
  );
}
