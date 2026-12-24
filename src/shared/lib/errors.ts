/** Error de acceso a datos con un mensaje apto para mostrar al usuario. */
export class RepositoryError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "RepositoryError";
  }
}

interface PostgrestLikeError {
  code?: string;
  message: string;
}

/** Traduce errores comunes de Postgres a mensajes en español. */
export function toRepositoryError(error: PostgrestLikeError, context: string): RepositoryError {
  switch (error.code) {
    case "23505":
      return new RepositoryError(`${context}: ya existe un registro con ese identificador.`, error.code);
    case "42501":
      return new RepositoryError(`${context}: no tienes permiso para hacer esto.`, error.code);
    case "42703":
    case "42P01":
    case "42883":
    case "PGRST200":
    case "PGRST202":
    case "PGRST204":
    case "PGRST205":
      return new RepositoryError(
        `${context}: la base de datos no está al día. Aplica las migraciones pendientes de supabase/migrations.`,
        error.code,
      );
    case "23503":
      return new RepositoryError(`${context}: hace referencia a algo que no existe.`, error.code);
    default:
      return new RepositoryError(`${context}: ${error.message}`, error.code);
  }
}

/** La tabla aún no existe: el código se publicó antes de aplicar su migración. PGRST200 sale si la consulta incluye tablas relacionadas. */
export const isMissingTable = (error: { code?: string }) => ["42P01", "PGRST200", "PGRST205"].includes(error.code ?? "");

/** Lo mismo, para una función de la base. */
export const isMissingFunction = (error: { code?: string }) => error.code === "42883" || error.code === "PGRST202";

/** Resultado estándar de las Server Actions (DRY). */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Ejecuta una carga de datos de un Server Component y devuelve el error con
 * mensaje legible (en producción Next.js oculta los mensajes de los errores).
 */
export async function loadOrError<T>(load: () => Promise<T>): Promise<{ data: T; error: null } | { data: null; error: string }> {
  try {
    return { data: await load(), error: null };
  } catch (error) {
    if (error instanceof RepositoryError) return { data: null, error: error.message };
    throw error;
  }
}
