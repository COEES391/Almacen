
// src/ai/flows/low-stock-alert-configuration.ts
'use server';
/**
 * @fileOverview Configures alerts for low stock levels using AI-driven suggestions.
 *
 * - configureLowStockAlert - A function that handles the configuration of low stock alerts.
 * - ConfigureLowStockAlertInput - The input type for the configureLowStockAlert function.
 * - ConfigureLowStockAlertOutput - The return type for the configureLowStockAlert function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ConfigureLowStockAlertInputSchema = z.object({
  productName: z.string().describe('El nombre del producto.'),
  currentStockLevel: z.number().describe('El nivel de stock actual del producto.'),
  averageDailyUsage: z.number().describe('El uso diario promedio del producto.'),
  leadTimeDays: z.number().describe('El tiempo de entrega en días para reponer el producto.'),
});
export type ConfigureLowStockAlertInput = z.infer<typeof ConfigureLowStockAlertInputSchema>;

const ConfigureLowStockAlertOutputSchema = z.object({
  alertThreshold: z
    .number()
    .describe(
      'El nivel de stock recomendado en el que se debe activar una alerta para evitar desabastecimientos.'
    ),
  alertMessage: z
    .string()
    .describe(
      'Un mensaje que describe la alerta y sugiere una cantidad de pedido basada en el tiempo de entrega y el uso promedio.'
    ),
});
export type ConfigureLowStockAlertOutput = z.infer<typeof ConfigureLowStockAlertOutputSchema>;

export async function configureLowStockAlert(
  input: ConfigureLowStockAlertInput
): Promise<ConfigureLowStockAlertOutput> {
  return configureLowStockAlertFlow(input);
}

const prompt = ai.definePrompt({
  name: 'configureLowStockAlertPrompt',
  input: {schema: ConfigureLowStockAlertInputSchema},
  output: {schema: ConfigureLowStockAlertOutputSchema},
  prompt: `Eres un asistente de IA que ayuda a los gerentes de almacén a configurar alertas de bajo stock.

  Dada la siguiente información sobre un producto, determine el nivel de stock apropiado en el que se debe activar una alerta para evitar desabastecimientos. Además, formule un mensaje para el gerente del almacén que describa la alerta y sugiera una cantidad para volver a pedir.

  Nombre del producto: {{{productName}}}
  Nivel de stock actual: {{{currentStockLevel}}}
  Uso diario promedio: {{{averageDailyUsage}}}
  Tiempo de entrega (días): {{{leadTimeDays}}}

  Considere factores como el tiempo de entrega, el uso diario promedio y los niveles de stock actuales para proporcionar la mejor recomendación. El alertThreshold debe ser un número que represente el nivel de stock. El alertMessage debe ser una cadena que proporcione contexto y orientación al usuario.

  Su respuesta DEBE estar formateada como un objeto JSON que se ajuste a este esquema:
  {
    "alertThreshold": number,
    "alertMessage": string
  }`,
});

const configureLowStockAlertFlow = ai.defineFlow(
  {
    name: 'configureLowStockAlertFlow',
    inputSchema: ConfigureLowStockAlertInputSchema,
    outputSchema: ConfigureLowStockAlertOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
