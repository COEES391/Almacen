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
  productName: z.string().describe('The name of the product.'),
  currentStockLevel: z.number().describe('The current stock level of the product.'),
  averageDailyUsage: z.number().describe('The average daily usage of the product.'),
  leadTimeDays: z.number().describe('The lead time in days to replenish the product.'),
});
export type ConfigureLowStockAlertInput = z.infer<typeof ConfigureLowStockAlertInputSchema>;

const ConfigureLowStockAlertOutputSchema = z.object({
  alertThreshold: z
    .number()
    .describe(
      'The recommended stock level at which an alert should be triggered to prevent stockouts.'
    ),
  alertMessage: z
    .string()
    .describe(
      'A message describing the alert and suggesting a reorder quantity based on lead time and average usage.'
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
  prompt: `You are an AI assistant that helps warehouse managers configure low stock alerts.

  Given the following information about a product, determine the appropriate stock level at which an alert should be triggered to prevent stockouts.  Also, formulate a message to the warehouse manager describing the alert and suggesting a reorder quantity.

  Product Name: {{{productName}}}
  Current Stock Level: {{{currentStockLevel}}}
  Average Daily Usage: {{{averageDailyUsage}}}
  Lead Time (Days): {{{leadTimeDays}}}

  Consider factors such as lead time, average daily usage, and current stock levels to provide the best recommendation.  The alertThreshold should be a number representing the stock level. The alertMessage should be a string providing context and guidance to the user.

  Your response MUST be formatted as a JSON object conforming to this schema:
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
