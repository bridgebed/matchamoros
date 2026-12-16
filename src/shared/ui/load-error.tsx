import Link from "next/link";

/** Aviso amable cuando no se pudieron cargar datos. */
export function LoadError({ message }: { message: string }) {
  return (
    <section role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-red-800">
      <p className="font-semibold">No se pudo cargar esta pantalla.</p>
      <p className="mt-1">{message}</p>
      <Link href="/diario" className="mt-2 inline-block underline">
        Volver al diario
      </Link>
    </section>
  );
}
