"use client";

/** Último recurso para errores inesperados dentro del diario. */
export default function JournalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3 p-5">
      <h1 className="font-serif text-2xl text-espresso">Algo salió mal</h1>
      <p className="text-coffee">
        Hubo un error inesperado al cargar el diario. Si se repite, revisa los logs de Vercel
        {error.digest ? ` con el código ${error.digest}` : ""}.
      </p>
      <button type="button" onClick={reset} className="min-h-12 rounded-xl bg-coffee font-semibold text-paper">
        Intentar de nuevo
      </button>
    </div>
  );
}
