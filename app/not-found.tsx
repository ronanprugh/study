import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">Not found</h1>
      <p className="mt-2 text-stone-500">
        That page or study set doesn’t exist.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Back to your sets
      </Link>
    </div>
  );
}
