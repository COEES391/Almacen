'use client';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { User } from '@/lib/definitions';
import { Save } from 'lucide-react';
import { useFirestore, setDocumentNonBlocking } from '@/firebase';
import { doc, collection } from 'firebase/firestore';

const userSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, { message: 'El nombre es obligatorio.' }),
  username: z.string().min(1, { message: 'El nombre de usuario es obligatorio.' }),
  password: z.string().min(1, 'La contraseña es obligatoria.'),
  role: z.enum(['Admin', 'Empleado'], { required_error: 'Se requiere un rol.' }),
});

type UserFormProps = {
  user: User | null;
  onSuccess: () => void;
};

export function UserForm({ user, onSuccess }: UserFormProps) {
  const { toast } = useToast();
  const db = useFirestore();

  const form = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      id: user?.id || undefined,
      name: user?.name || '',
      username: user?.username || '',
      password: user?.password || '',
      role: (user?.role as any) || 'Empleado',
    },
  });
  
  useEffect(() => {
    form.reset({
      id: user?.id || undefined,
      name: user?.name || '',
      username: user?.username || '',
      password: user?.password || '',
      role: (user?.role as any) || 'Empleado',
    });
  }, [user, form]);

  async function handleSubmit(data: z.infer<typeof userSchema>) {
    if (!db) return;

    // Si no tiene ID (es nuevo), generamos uno de Firestore
    const userId = data.id || doc(collection(db, 'user_profiles')).id;
    const userRef = doc(db, 'user_profiles', userId);

    const userData = {
      ...data,
      id: userId,
      updatedAt: new Date().toISOString(),
    };

    // Guardado persistente en Firestore
    setDocumentNonBlocking(userRef, userData, { merge: true });

    toast({
      title: 'Usuario guardado',
      description: `El usuario "${data.name}" se ha guardado correctamente.`,
    });
    onSuccess();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre completo</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., Juan Pérez" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre de usuario</FormLabel>
              <FormControl>
                <Input placeholder="p. ej., jperez" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña</FormLabel>
              <FormControl>
                <Input type="text" placeholder="Ingrese contraseña" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Rol</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione un rol" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Empleado">Empleado</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            <Save className="mr-2 h-4 w-4" />
            {form.formState.isSubmitting ? 'Guardando...' : 'Guardar Usuario'}
        </Button>
      </form>
    </Form>
  );
}