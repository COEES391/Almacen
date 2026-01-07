
'use server';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { configureLowStockAlert } from '@/ai/flows/low-stock-alert-configuration';
import type { ConfigureLowStockAlertOutput } from '@/ai/flows/low-stock-alert-configuration';

const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(1, { message: "Password is required." }),
});

const signupSchema = z.object({
  name: z.string().min(1, { message: "Name is required." }),
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

const stockLogSchema = z.object({
  productName: z.string().min(1, 'Product name is required'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
  actor: z.string().min(1, 'Field is required'), // Supplier or Destination
});

const alertConfigSchema = z.object({
  productName: z.string().min(1, 'Product name is required'),
  currentStockLevel: z.coerce.number().min(0, 'Stock level must be 0 or more'),
  averageDailyUsage: z.coerce.number().min(0, 'Daily usage must be 0 or more'),
  leadTimeDays: z.coerce.number().min(0, 'Lead time must be 0 or more'),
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
      message: 'Invalid fields',
    };
  }

  // Mock authentication logic
  // In a real app, you would check credentials against a database
  console.log('User logged in (mock):', validatedFields.data.email);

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
      message: 'Invalid fields',
    };
  }

  // Mock user creation
  console.log('User signed up (mock):', validatedFields.data.email);

  redirect('/dashboard');
}

export async function addStockIn(prevState: FormState, formData: FormData): Promise<FormState> {
    const validatedFields = stockLogSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: "Invalid input."
        }
    }
    console.log("Stock In (mock): ", validatedFields.data);
    return { success: true, message: `Successfully logged ${validatedFields.data.quantity} units of ${validatedFields.data.productName}.`};
}

export async function addStockOut(prevState: FormState, formData: FormData): Promise<FormState> {
    const validatedFields = stockLogSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: "Invalid input."
        }
    }
    console.log("Stock Out (mock): ", validatedFields.data);
    return { success: true, message: `Successfully logged ${validatedFields.data.quantity} units of ${validatedFields.data.productName} removal.`};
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
      message: 'Invalid input fields.',
    };
  }

  try {
    const result = await configureLowStockAlert(validatedFields.data);
    return {
      data: result,
      message: 'Suggestion generated successfully.',
    };
  } catch (error) {
    console.error('AI Error:', error);
    return {
      data: null,
      message: 'Failed to generate suggestion. Please try again.',
    };
  }
}
