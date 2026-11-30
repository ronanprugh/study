import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetEditor } from "@/components/set-editor";
import { requireUser } from "@/lib/auth/session";
import { updateSet } from "@/lib/sets/actions";
import { getSet } from "@/lib/sets/queries";
import { withBase } from "@/lib/base-path";

export const metadata: Metadata = { title: "Edit set" };

export default async function EditSetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const set = await getSet(user.id, id);
  if (!set) notFound();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Edit set</h1>
      <SetEditor
        submitLabel="Save changes"
        onCancelHref={withBase(`/sets/${set.id}`)}
        onSave={updateSet.bind(null, set.id)}
        initial={{
          title: set.title,
          description: set.description,
          cards: set.cards.map((c) => ({
            id: c.id,
            term: c.term,
            definition: c.definition,
            termImage: c.termImage,
            definitionImage: c.definitionImage,
          })),
        }}
      />
    </div>
  );
}
