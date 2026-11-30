import { z } from "zod";
import { isAllowedImageSrc } from "@/lib/images";

export const MAX_CARDS = 2000;
export const MAX_TERM = 2000;
export const MAX_DEFINITION = 5000;

const imageSchema = z
  .string()
  .trim()
  .nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || isAllowedImageSrc(v), {
    message:
      "Images must be https:// links or embedded images under about 300 KB.",
  });

export const cardInputSchema = z
  .object({
    id: z.uuid().optional(),
    term: z
      .string()
      .trim()
      .max(MAX_TERM, `Terms are limited to ${MAX_TERM} characters.`),
    definition: z
      .string()
      .trim()
      .max(
        MAX_DEFINITION,
        `Definitions are limited to ${MAX_DEFINITION} characters.`,
      ),
    termImage: imageSchema,
    definitionImage: imageSchema,
  })
  .refine((c) => c.term || c.termImage, {
    message: "Every card needs a term (text or an image).",
    path: ["term"],
  })
  .refine((c) => c.definition || c.definitionImage, {
    message: "Every card needs a definition (text or an image).",
    path: ["definition"],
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
