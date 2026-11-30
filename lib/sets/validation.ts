import { z } from "zod";

export const MAX_CARDS = 2000;
export const MAX_TERM = 2000;
export const MAX_DEFINITION = 5000;

export const cardInputSchema = z.object({
  id: z.uuid().optional(),
  term: z
    .string()
    .trim()
    .min(1, "Every card needs a term.")
    .max(MAX_TERM, `Terms are limited to ${MAX_TERM} characters.`),
  definition: z
    .string()
    .trim()
    .min(1, "Every card needs a definition.")
    .max(
      MAX_DEFINITION,
      `Definitions are limited to ${MAX_DEFINITION} characters.`,
    ),
});

export const setInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your set a title.")
    .max(200, "Titles are limited to 200 characters."),
  description: z
    .string()
    .trim()
    .max(2000, "Descriptions are limited to 2000 characters.")
    .default(""),
  cards: z
    .array(cardInputSchema)
    .min(1, "Add at least one card.")
    .max(MAX_CARDS, `Sets are limited to ${MAX_CARDS} cards.`),
});

export type CardInput = z.input<typeof cardInputSchema>;
export type SetInput = z.input<typeof setInputSchema>;
