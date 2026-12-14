import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-prose py-12">
      <h1 className="text-2xl font-semibold">Esta página no existe</h1>
      <p className="mt-2">Puede que la carta se haya eliminado.</p>
      <Link href="/" className="mt-3 inline-flex min-h-11 items-center underline underline-offset-4">
        Ver la colección
      </Link>
    </div>
  );
}
