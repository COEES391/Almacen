'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type { Product } from '@/lib/definitions';
import { Barcode, PackageSearch, Loader2, Warehouse, CheckCircle2 } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const stockLogSchema = z.object({
  skuSearch: z.string().optional(),
  productId: z.string({ required_error: 'Se requiere seleccionar un producto.' }),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  unit: z.enum(['Pieza', 'Caja', 'Garrafa', 'Cubeta', 'Tambo'], { required_error: 'La unidad es obligatoria.' }),
  actor: z.string().min(1, 'Se requiere el nombre del proveedor.'),
  observations: z.string().optional(),
  warehouse: z.string().min(1, 'Seleccione un almacén.'),
});

type StockInFormProps = {
    products: Product[];
}

export function StockInForm({ products }: StockInFormProps) {
  const { toast } = useToast();
  const db = useFirestore();
  const skuInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingValues, setPendingValues] = useState<z.infer<typeof stockLogSchema> | null>(null);
  
  const form = useForm<z.infer<typeof stockLogSchema>>({
    resolver: zodResolver(stockLogSchema),
    defaultValues: {
      skuSearch: '',
      productId: '',
      quantity: 1,
      unit: 'Pieza',
      actor: '',
      observations: '',
      warehouse: '',
    },
  });

  const allRegisteredWarehouses = useMemo(() => {
    const warehouses = new Set<string>();
    products.forEach(p => {
      p.locations?.forEach(loc => {
        if (loc.warehouse) warehouses.add(loc.warehouse);
      });
    });
    if (warehouses.size === 0) warehouses.add('Almacén Principal');
    return Array.from(warehouses).sort();
  }, [products]);

  const skuValue = form.watch('skuSearch');
  useEffect(() => {
    if (skuValue && skuValue.length >= 2) {
      const matchedProduct = products.find(p => p.sku.toLowerCase() === skuValue.toLowerCase());
      if (matchedProduct) {
        form.setValue('productId', matchedProduct.id);
        if (matchedProduct.locations.length > 0) {
            form.setValue('warehouse', matchedProduct.locations[0].warehouse);
            form.setValue('unit', matchedProduct.locations[0].unit);
        }
      }
    }
  }, [skuValue, products, form]);

  const selectedProductId = form.watch('productId');
  const selectedProduct = products.find(p => p.id === selectedProductId);

  function onSubmit(values: z.infer<typeof stockLogSchema>) {
    setPendingValues(values);
    setShowConfirm(true);
  }

  async function handleConfirm() {
    if (!db || !selectedProduct || !pendingValues) return;
    setIsSubmitting(true);
    setShowConfirm(false);

    try {
        const productRef = doc(db, 'inventory_items', selectedProduct.id);
        
        let warehouseFound = false;
        const updatedLocations = selectedProduct.locations.map(loc => {
            if (loc.warehouse === pendingValues.warehouse) {
                warehouseFound = true;
                return { ...loc, quantity: loc.quantity + pendingValues.quantity, unit: pendingValues.unit };
            }
            return loc;
        });

        if (!warehouseFound) {
            updatedLocations.push({ warehouse: pendingValues.warehouse, quantity: pendingValues.quantity, unit: pendingValues.unit });
        }

        updateDocumentNonBlocking(productRef, {
            locations: updatedLocations,
            updatedAt: new Date().toISOString()
        });

        const logsRef = collection(db, 'stock_logs');
        addDocumentNonBlocking(logsRef, {
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            sku: selectedProduct.sku,
            type: 'in',
            quantity: pendingValues.quantity,
            unit: pendingValues.unit,
            date: new Date().toISOString(),
            actor: pendingValues.actor,
            observations: pendingValues.observations,
            warehouse: pendingValues.warehouse
        });

        toast({
            title: "Stock registrado",
            description: `Añadido ${pendingValues.quantity} ${pendingValues.unit}(s) a ${selectedProduct.name}.`,
        });

        form.reset({
            skuSearch: '',
            productId: '',
            quantity: 1,
            unit: 'Pieza',
            actor: '',
            observations: '',
            warehouse: '',
        });
        setPendingValues(null);
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "No se pudo actualizar el inventario.",
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <FormField
                control={form.control}
                name="skuSearch"
                render={({ field }) => (
                  <FormItem className="bg-muted/30 p-4 rounded-lg border-2 border-dashed border-primary/20">
                    <FormLabel className="flex items-center gap-2 text-xs uppercase font-black text-[#6a1b31]">
                      <Barcode className="h-3 w-3" />
                      Escanear SKU
                    </FormLabel>
                    <FormControl>
                      <Input 
                          {...field} 
                          ref={skuInputRef}
                          placeholder="SKU o Código..." 
                          className="bg-background h-10 border-primary/20"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="productId"
                render={({ field }) => (
                  <FormItem className="flex flex-col justify-end">
                    <FormLabel className="flex items-center gap-2 text-xs uppercase font-black text-[#6a1b31]">
                      <PackageSearch className="h-3 w-3" />
                      Producto
                    </FormLabel>
                    <Select onValueChange={(val) => {
                        field.onChange(val);
                        const prod = products.find(p => p.id === val);
                        if (prod && prod.locations.length > 0) {
                            form.setValue('warehouse', prod.locations[0].warehouse);
                            form.setValue('unit', prod.locations[0].unit);
                        }
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-10 border-primary/20">
                          <SelectValue placeholder="Elegir..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products.map(product => (
                          <SelectItem key={product.id} value={product.id}>
                              {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              <FormField
                control={form.control}
                name="warehouse"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2 text-[10px] uppercase font-bold text-muted-foreground">
                      <Warehouse className="h-3 w-3" />
                      Destino
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-10 border-primary/20">
                          <SelectValue placeholder="Bodega..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {allRegisteredWarehouses.map(w => (
                          <SelectItem key={w} value={w}>{w}</SelectItem>
                        ))}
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
                    <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">Cantidad</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} className="h-10 border-primary/20" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">Unidad</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                          <SelectTrigger className="h-10 border-primary/20">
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
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="actor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">Proveedor</FormLabel>
                    <FormControl>
                      <Input placeholder="Nombre..." {...field} className="h-10 border-primary/20" />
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
                <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">Notas</FormLabel>
                <FormControl>
                  <Textarea placeholder="..." {...field} className="min-h-[80px] border-primary/20" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full bg-primary text-primary-foreground h-12 text-md font-black uppercase shadow-lg" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Registrar Entrada'}
          </Button>
        </form>
      </Form>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent className="w-[95vw] sm:max-w-md border-none shadow-2xl rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#6a1b31] uppercase font-black flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Confirmar Registro de Entrada
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="text-sm pt-2 text-muted-foreground">
                ¿Son correctos los datos seleccionados para este ingreso de mercancía?
                {pendingValues && (
                  <div className="mt-4 p-4 bg-muted/50 rounded-xl space-y-2 border border-primary/5">
                    <div className="font-bold text-primary uppercase text-[10px]">Resumen de Carga:</div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <span className="text-muted-foreground">Producto:</span>
                      <span className="font-bold text-right truncate">{selectedProduct?.name}</span>
                      <span className="text-muted-foreground">Cantidad:</span>
                      <span className="font-bold text-right">{pendingValues.quantity} {pendingValues.unit}(s)</span>
                      <span className="text-muted-foreground">Bodega Destino:</span>
                      <span className="font-bold text-right">{pendingValues.warehouse}</span>
                      <span className="text-muted-foreground">Proveedor:</span>
                      <span className="font-bold text-right">{pendingValues.actor}</span>
                    </div>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="w-full sm:w-auto font-bold uppercase text-[10px] h-10 rounded-xl">Revisar Datos</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirm}
              className="w-full sm:w-auto bg-primary text-white hover:bg-primary/90 font-bold uppercase text-[10px] h-10 rounded-xl shadow-md"
            >
              Confirmar e Ingresar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}