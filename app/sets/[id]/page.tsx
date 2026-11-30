import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardFace } from "@/components/card-face";
import { ProgressBar, ProgressLegend } from "@/components/progress-bar";
import { MasteryToggle } from "@/components/mastery-toggle";
import { VisibilityToggle } from "@/components/visibility-toggle";
import { DangerActions } from "@/components/set-actions-menu";
import { requireUser } from "@/lib/auth/session";
import { withBase } from "@/lib/base-path";
import { formatDuration } from "@/lib/format";
import { getSet } from "@/lib/sets/queries";
import { recentAccuracy } from "@/lib/study/accuracy";
import {
  QUIZ_MAX_ANSWER_LENGTH,
  quizEligibility,
  quizUnavailableReason,
} from "@/lib/study/quiz";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const user = await requireUser();
  const set = await getSet(user.id, id);
  return { title: set?.title ?? "Set not found" };
}

const STATUS_STYLES = {
  new: "bg-stone-100 text-stone-600",
  learning: "bg-amber-100 text-amber-800",
  mastered: "bg-teal-100 text-teal-800",
} as const;

const STATUS_LABELS = {
  new: "Not studied",
  learning: "Learning",
  mastered: "Mastered",
} as const;

export default async function SetPage({ params }: Params) {
  const { id } = await params;
  const user = await requireUser();
  const set = await getSet(user.id, id);
  if (!set) notFound();

  const total = set.cards.length;
  const mastered = set.cards.filter((c) => c.status === "mastered").length;
  const learning = set.cards.filter((c) => c.status === "learning").length;

  const quizTerm = quizEligibility(set.cards, "term");
  const quizDefinition = quizEligibility(set.cards, "definition");

  const modes = [
    {
      href: `/sets/${set.id}/flashcards`,
      name: "Flashcards",
      text: "Flip and sort",
      icon: "▭",
    },
    {
      href: `/sets/${set.id}/learn`,
      name: "Learn",
      text:
        mastered === total && total > 0
          ? "All mastered!"
          : `${total - mastered} to master`,
      icon: "◎",
    },
    {
      href: `/sets/${set.id}/match`,
      name: "Match",
      text: set.bestMatchMs
        ? `Best ${formatDuration(set.bestMatchMs)}`
        : "Beat the clock",
      icon: "⧉",
      disabled: total < 2,
      disabledText: "Needs 2+ cards",
      disabledTitle: "Needs at least 2 cards",
    },
    {
      href: `/sets/${set.id}/quiz`,
      name: "Quiz",
      text: "Type the answers",
      icon: "✎",
      disabled: !quizTerm.available && !quizDefinition.available,
      disabledText: `Answers must be under ${QUIZ_MAX_ANSWER_LENGTH} chars`,
      disabledTitle: [
        `Answer with term: ${quizUnavailableReason(quizTerm, "term")}`,
        `Answer with definition: ${quizUnavailableReason(quizDefinition, "definition")}`,
      ].join("\n"),
    },
  ];

  return (
    <div>
      <Link href="/" className="btn-ghost -ml-3 mb-2 text-sm">
        ← Your sets
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        {set.title}
      </h1>
      {set.description ? (
        <p className="mt-2 max-w-2xl whitespace-pre-wrap text-stone-600">
          {set.description}
        </p>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {modes.map((m) =>
          m.disabled ? (
            <div
              key={m.name}
              className="surface flex items-center gap-3 p-4 opacity-50"
              title={m.disabledTitle}
            >
              <span className="grid size-10 place-items-center rounded-xl bg-stone-100 text-xl">
                {m.icon}
              </span>
              <div>
                <div className="font-semibold">{m.name}</div>
                <div className="text-sm text-stone-500">{m.disabledText}</div>
              </div>
            </div>
          ) : (
            <Link
              key={m.name}
              href={m.href}
              className="surface group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-teal-600/50 hover:shadow-md"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-teal-50 text-xl text-teal-700 group-hover:bg-teal-100">
                {m.icon}
              </span>
              <div>
                <div className="font-semibold">{m.name}</div>
                <div className="text-sm text-stone-500">{m.text}</div>
              </div>
            </Link>
          ),
        )}
      </div>

      <section className="surface mt-6 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Progress</h2>
          <span className="text-sm text-stone-500">
            {total === 0 ? 0 : Math.round((mastered / total) * 100)}% mastered
          </span>
        </div>
        <ProgressBar
          className="mt-3"
          mastered={mastered}
          learning={learning}
          total={total}
        />
        <div className="mt-3">
          <ProgressLegend
            mastered={mastered}
            learning={learning}
            total={total}
          />
        </div>
      </section>

      <div className="mt-6">
        <VisibilityToggle setId={set.id} isPublic={set.isPublic} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/sets/${set.id}/edit`} className="btn-secondary">
          Edit
        </Link>
        <a
          href={withBase(`/api/sets/${set.id}/export`)}
          className="btn-secondary"
          download
        >
          Export CSV
        </a>
        <DangerActions setId={set.id} title={set.title} />
      </div>

      <section className="mt-10">
        <h2 className="mb-3 font-semibold">
          Terms in this set{" "}
          <span className="font-normal text-stone-500">({total})</span>
        </h2>
        <ul className="space-y-2">
          {set.cards.map((c) => {
            const accuracy = recentAccuracy(c.recentResults);
            return (
              <li
                key={c.id}
                className="surface grid gap-2 p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-start sm:gap-6"
              >
                <CardFace
                  text={c.term}
                  image={c.termImage}
                  className="items-start!"
                  imageClassName="max-h-28"
                  textClassName="font-medium"
                />
                <CardFace
                  text={c.definition}
                  image={c.definitionImage}
                  className="items-start!"
                  imageClassName="max-h-28"
                  textClassName="text-stone-600"
                />
                <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[c.status]}`}
                  >
                    {STATUS_LABELS[c.status]}
                  </span>
                  {accuracy ? (
                    <span
                      className="text-xs whitespace-nowrap text-stone-500"
                      title={`${accuracy.correct} of the ${accuracy.attempts} most recent answers correct (Learn and Quiz)`}
                    >
                      <span
                        className={`font-semibold tabular-nums ${
                          accuracy.percent >= 80
                            ? "text-teal-700"
                            : accuracy.percent >= 50
                              ? "text-amber-700"
                              : "text-red-600"
                        }`}
                      >
                        {accuracy.percent}%
                      </span>{" "}
                      · last {accuracy.attempts}
                    </span>
                  ) : (
                    <span className="text-xs whitespace-nowrap text-stone-400">
                      No answers yet
                    </span>
                  )}
                  <MasteryToggle
                    setId={set.id}
                    cardId={c.id}
                    mastered={c.status === "mastered"}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
