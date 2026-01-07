
'use client';

import { useEffect, useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getAlertSuggestion } from '@/lib/actions';
import type { AlertSuggestionState, Product } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Lightbulb, Terminal } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const alertConfigSchema = z.object({
  productName: z.string({ required_error: 'Product name is required.' }),
  currentStockLevel: z.coerce.number().min(0, 'Stock level must be 0 or more'),
  averageDailyUsage: z.coerce.number().min(0, 'Daily usage must be 0 or more'),
  leadTimeDays: z.coerce.number().min(0, 'Lead time must be 0 or more'),
});

type AlertConfigFormProps = {
    products: Product[];
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={pending}>
      <Lightbulb className="mr-2 h-4 w-4" />
      {pending ? 'Analyzing...' : 'Get Suggestion'}
    </Button>
  );
}

export function AlertConfigForm({ products }: AlertConfigFormProps) {
  const { toast } = useToast();
  const initialState: AlertSuggestionState = { message: '', errors: {}, data: null };
  const [state, dispatch] = useFormState(getAlertSuggestion, initialState);

  const form = useForm({
    resolver: zodResolver(alertConfigSchema),
    defaultValues: {
      productName: '',
      currentStockLevel: 0,
      averageDailyUsage: 0,
      leadTimeDays: 0,
    },
  });

  const onProductChange = (productName: string) => {
    const product = products.find(p => p.name === productName);
    if(product) {
      form.setValue('currentStockLevel', product.quantity);
    }
    form.setValue('productName', productName);
  };

  useEffect(() => {
    if (state.message && !state.data) {
        toast({
            variant: "destructive",
            title: "Error",
            description: state.message,
        });
    }
  }, [state, toast]);

  return (
    <div className='space-y-8'>
      <Form {...form}>
        <form action={dispatch} className="space-y-6">
          <FormField
            control={form.control}
            name="productName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Product Name</FormLabel>
                <Select onValueChange={onProductChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a product" />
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
             <FormField
              control={form.control}
              name="currentStockLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current Stock</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="averageDailyUsage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Avg. Daily Usage</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="leadTimeDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lead Time (Days)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <SubmitButton />
        </form>
      </Form>

      {state.data && (
        <Alert>
            <Terminal className="h-4 w-4" />
            <AlertTitle className="font-headline">AI Recommendation</AlertTitle>
            <AlertDescription className="mt-2 space-y-2">
                <p><strong>Recommended Alert Threshold:</strong> {state.data.alertThreshold} units</p>
                <p className='leading-relaxed'>{state.data.alertMessage}</p>
            </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
