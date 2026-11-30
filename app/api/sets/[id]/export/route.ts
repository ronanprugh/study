import { getCurrentUser } from "@/lib/auth/session";
import { toCsv } from "@/lib/import/to-csv";
import { getSet } from "@/lib/sets/queries";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const set = await getSet(user.id, id);
  if (!set) return new Response("Not found", { status: 404 });

  const fileName =
    set.title
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "study-set";
  return new Response(toCsv(set.title, set.description, set.cards), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
