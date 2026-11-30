import { MAX_CARDS } from "@/lib/sets/validation";
import { parseImport, type ImportFormat, type ParseResult } from "./index";
import { prepareImages } from "./shrink-images";

// Generous because HTML exports can embed images; those are shrunk before
// saving (see prepareImages).
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

/**
 * Full browser-side import of one file's text: parse it, shrink/validate
 * any images, and cap the card count. `onPreparingImages` fires while
 * images are being processed.
 */
export async function loadImport(
  name: string,
  text: string,
  format?: ImportFormat,
  onPreparingImages?: (preparing: boolean) => void,
): Promise<ParseResult> {
  let result = parseImport(name, text, format);
  if (result.cards.some((c) => c.termImage || c.definitionImage)) {
    onPreparingImages?.(true);
    try {
      result = await prepareImages(result);
    } finally {
      onPreparingImages?.(false);
    }
  }
  if (result.cards.length > MAX_CARDS) {
    result = {
      ...result,
      cards: result.cards.slice(0, MAX_CARDS),
      warnings: [
        ...result.warnings,
        `Only the first ${MAX_CARDS} of ${result.cards.length} cards were kept.`,
      ],
    };
  }
  return result;
}
