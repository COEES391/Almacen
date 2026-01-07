
'use server';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { configureLowStockAlert } from '@/ai/flows/low-stock-alert-configuration';
import type { ConfigureLowStockAlertOutput } from '@/ai/flows/low-stock-alert-configuration';
import { revalidatePath } from 'next/cache';
import type { ProductLocation } from './definitions';

const loginSchema = z.object({
  username: z.string().min(1, { message: "Por favor, ingrese un nombre de usuario." }),
  password: z.string().min(1, { message: "Se requiere contraseña." }),
});

const signupSchema = z.object({
  name: z.string().min(1, { message: "El nombre es obligatorio." }),
  username: z.string().min(1, { message: "El nombre de usuario es obligatorio." }),
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
});

const stockLogSchema = z.object({
  productName: z.string().min(1, 'Se requiere el nombre del producto'),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser de al menos 1'),
  actor: z.string().min(1, 'El campo es obligatorio'), // Supplier or Destination
  observations: z.string().optional(),
});

const alertConfigSchema = z.object({
  productName: z.string().min(1, 'Se requiere el nombre del producto'),
  currentStockLevel: z.coerce.number().min(0, 'El nivel de stock debe ser 0 o más'),
  averageDailyUsage: z.coerce.number().min(0, 'El uso diario debe ser 0 o más.'),
  leadTimeDays: z.coerce.number().min(0, 'El tiempo de entrega debe ser de 0 o más'),
});

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, { message: 'El nombre es obligatorio.' }),
  sku: z.string().min(1, { message: 'El SKU es obligatorio.' }),
  supplier: z.string().min(1, { message: 'El proveedor es obligatorio.' }),
  imageUrl: z.string().url({ message: 'Por favor, ingrese una URL de imagen válida.' }).optional().or(z.literal('')),
  locations: z.string().transform((str, ctx) => {
    try {
      const parsed = JSON.parse(str);
      const locationSchema = z.array(z.object({
        warehouse: z.string().min(1, { message: "El nombre del almacén es obligatorio."}),
        quantity: z.coerce.number().min(0, { message: "La cantidad no puede ser negativa."})
      })).min(1, { message: "Debe especificar al menos una ubicación."});
      return locationSchema.parse(parsed);
    } catch (e) {
      ctx.addIssue({ code: 'custom', message: 'Ubicaciones no válidas.' });
      return z.NEVER;
    }
  }),
});


type FormState = {
  message: string;
  errors?: Record<string, string[] | undefined>;
  success?: boolean;
};

export async function login(prevState: FormState, formData: FormData): Promise<FormState> {
  const validatedFields = loginSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Campos inválidos',
    };
  }

  const { username, password } = validatedFields.data;

  if (username !== 'admin' || password !== '12345') {
    return {
      message: 'Usuario o contraseña invalido.',
      errors: {}
    };
  }
  
  console.log('Usuario inició sesión (simulado):', validatedFields.data.username);

  // Redirect to dashboard on successful login
  redirect('/dashboard');
}

export async function signup(prevState: FormState, formData: FormData): Promise<FormState> {
  const validatedFields = signupSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Campos inválidos',
    };
  }

  // Mock user creation
  console.log('Usuario registrado (simulado):', validatedFields.data.username);

  redirect('/dashboard');
}

export async function addStockIn(prevState: FormState, formData: FormData): Promise<FormState> {
    const validatedFields = stockLogSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: "Entrada inválida."
        }
    }
    console.log("Stock In (mock): ", validatedFields.data);
    return { success: true, message: `Se registraron exitosamente ${validatedFields.data.quantity} unidades de ${validatedFields.data.productName}.`};
}

export async function addStockOut(prevState: FormState, formData: FormData): Promise<FormState> {
    const validatedFields = stockLogSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: "Entrada inválida."
        }
    }
    console.log("Stock Out (mock): ", validatedFields.data);
    return { success: true, message: `Se registraron exitosamente ${validatedFields.data.quantity} unidades de ${validatedFields.data.productName} eliminadas.`};
}

export type AlertSuggestionState = {
    data: ConfigureLowStockAlertOutput | null,
    message: string,
    errors?: any 
}

export async function getAlertSuggestion(
  prevState: AlertSuggestionState,
  formData: FormData
): Promise<AlertSuggestionState> {
  
  const validatedFields = alertConfigSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      data: null,
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Campos de entrada inválidos.',
    };
  }

  try {
    const result = await configureLowStockAlert(validatedFields.data);
    return {
      data: result,
      message: 'Sugerencia generada con éxito.',
    };
  } catch (error) {
    console.error('AI Error:', error);
    return {
      data: null,
      message: 'No se pudo generar la sugerencia. Inténtalo de nuevo.',
    };
  }
}

export async function saveProduct(formData: FormData): Promise<FormState> {
  const validatedFields = productSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Campos inválidos.',
      success: false,
    };
  }

  const { id, ...productData } = validatedFields.data;

  if (id) {
    // Mock update
    console.log('Updating product (mock):', id, productData);
  } else {
    // Mock create
    console.log('Creating product (mock):', productData);
  }
  
  revalidatePath('/products');
  revalidatePath('/dashboard');
  return { 
    message: `Producto "${productData.name}" guardado con éxito.`,
    success: true,
  };
}

export async function deleteProduct(formData: FormData): Promise<FormState> {
  const id = formData.get('id') as string;
  if (!id) {
    return { message: 'ID de producto no válido.', success: false };
  }
  
  // Mock delete
  console.log('Deleting product (mock):', id);
  
  revalidatePath('/products');
  revalidatePath('/dashboard');
  return { message: 'Producto eliminado con éxito.', success: true };
}
