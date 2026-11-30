type Props = {
  mastered: number;
  learning: number;
  total: number;
  className?: string;
};

export function ProgressBar({ mastered, learning, total, className }: Props) {
  const pct = (n: number) => (total === 0 ? 0 : (n / total) * 100);
  return (
    <div
      className={`flex h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800 ${className ?? ""}`}
      role="img"
      aria-label={`${mastered} mastered, ${learning} learning, ${total - mastered - learning} not studied`}
    >
      <div
        className="bg-teal-600 transition-[width] dark:bg-teal-400"
        style={{ width: `${pct(mastered)}%` }}
      />
      <div
        className="bg-amber-400 transition-[width] dark:bg-amber-500"
        style={{ width: `${pct(learning)}%` }}
      />
    </div>
  );
}

export function ProgressLegend({
  mastered,
  learning,
  total,
}: Omit<Props, "className">) {
  const items = [
    { label: "Mastered", n: mastered, dot: "bg-teal-600 dark:bg-teal-400" },
    { label: "Learning", n: learning, dot: "bg-amber-400 dark:bg-amber-500" },
    {
      label: "Not studied",
      n: total - mastered - learning,
      dot: "bg-stone-300 dark:bg-stone-700",
    },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600 dark:text-stone-400">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-full ${i.dot}`} aria-hidden />
          <span className="font-semibold text-stone-900 tabular-nums dark:text-stone-100">
            {i.n}
          </span>
          {i.label}
        </li>
      ))}
    </ul>
  );
}
