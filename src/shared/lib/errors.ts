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
    case "23503":
      return new RepositoryError(`${context}: hace referencia a algo que no existe.`, error.code);
    default:
      return new RepositoryError(`${context}: ${error.message}`, error.code);
  }
}

/** Resultado estándar de las Server Actions (DRY). */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
