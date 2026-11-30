import Link from "next/link";

export function StudyHeader({
  setId,
  title,
  mode,
  children,
}: {
  setId: string;
  title: string;
  mode: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <Link
          href={`/sets/${setId}`}
          className="text-sm text-stone-500 hover:text-teal-700 dark:text-stone-400 dark:hover:text-teal-400"
        >
          ← {title}
        </Link>
        <h1 className="text-xl font-bold tracking-tight">{mode}</h1>
      </div>
      {children}
    </div>
  );
}
