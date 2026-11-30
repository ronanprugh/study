import { isAllowedImageSrc } from "@/lib/images";
import type { ParseResult } from "./types";

const MAX_SIDE_PX = 800;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read image"));
    img.src = src;
  });
}

/**
 * Re-encodes an embedded (data:) raster image at most 800px on its longest
 * side, as WebP (or JPEG where the browser can't encode WebP). SVGs are
 * kept as-is. Returns null if the image can't be read.
 */
async function shrinkDataImage(src: string): Promise<string | null> {
  if (src.startsWith("data:image/svg+xml")) return src;
  try {
    const img = await loadImage(src);
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return src;
    ctx.fillStyle = "#ffffff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let out = canvas.toDataURL("image/webp", 0.8);
    if (!out.startsWith("data:image/webp")) {
      out = canvas.toDataURL("image/jpeg", 0.82);
    }
    // Keep the original if re-encoding made it bigger (e.g. tiny PNGs).
    return out.length < src.length ? out : src;
  } catch {
    return null;
  }
}

/**
 * Shrinks embedded images and drops any image the server would reject
 * (see isAllowedImageSrc), adding a warning for each kind of problem.
 */
export async function prepareImages(result: ParseResult): Promise<ParseResult> {
  let dropped = 0;
  const fix = async (src?: string) => {
    if (!src) return undefined;
    const next = src.startsWith("data:") ? await shrinkDataImage(src) : src;
    if (next && isAllowedImageSrc(next)) return next;
    dropped++;
    return undefined;
  };

  const cards = [];
  for (const card of result.cards) {
    const termImage = await fix(card.termImage);
    const definitionImage = await fix(card.definitionImage);
    cards.push({
      term: card.term,
      definition: card.definition,
      ...(termImage ? { termImage } : {}),
      ...(definitionImage ? { definitionImage } : {}),
    });
  }

  const warnings = [...result.warnings];
  if (dropped > 0) {
    warnings.push(
      `${dropped} image${dropped === 1 ? " was" : "s were"} left out because ${dropped === 1 ? "it" : "they"} couldn't be read or ${dropped === 1 ? "is" : "are"} too large.`,
    );
  }
  return { ...result, cards, warnings };
}
