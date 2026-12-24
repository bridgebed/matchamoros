import { CONTACT_INSTAGRAM } from "@/shared/lib/config";

const NO_ACCOUNT = "Ese correo no tiene cuenta. Revisa que esté bien escrito o solicita acceso.";

/** Traduce los códigos de error de Supabase Auth a mensajes claros en español. */
const MESSAGES: Record<string, string> = {
  over_email_send_rate_limit:
    "Ya se mandaron demasiados correos en la última hora. Espera un rato e inténtalo de nuevo, o usa el último que te llegó.",
  over_request_rate_limit: "Demasiados intentos seguidos. Espera un minuto e inténtalo de nuevo.",
  signup_disabled: NO_ACCOUNT,
  otp_disabled: NO_ACCOUNT,
  user_not_found: NO_ACCOUNT,
  email_address_invalid: "Ese correo no parece válido.",
  email_address_not_authorized:
    `No podemos mandar correos a esa dirección. Escríbeme por Instagram a @${CONTACT_INSTAGRAM} y te ayudo a entrar.`,
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Falta confirmar tu correo: abre el enlace que te llegó y vuelve a entrar.",
  weak_password: "La contraseña es muy débil. Usa al menos 8 caracteres, mezclando letras y números.",
  same_password: "La contraseña nueva es igual a la actual.",
  reauthentication_needed: "Por seguridad vuelve a entrar y cambia la contraseña de inmediato.",
  email_provider_disabled: "Entrar con correo está desactivado por ahora.",
};

export function authErrorMessage(code: string | undefined, status?: number): string {
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (status === 429) return MESSAGES.over_email_send_rate_limit;
  return `No se pudo completar${code ? ` (código: ${code})` : ""}. Inténtalo de nuevo en unos minutos.`;
}

const REQUEST_CLOSED = `No se están recibiendo solicitudes por aquí en este momento. Escríbeme por Instagram a @${CONTACT_INSTAGRAM}.`;
const ALREADY_REGISTERED = "Ese correo ya tiene cuenta. Entra con tu contraseña para ver si ya te dieron acceso.";

export const REQUESTS_FULL = `Hay muchas solicitudes por revisar y por ahora no se reciben más. Intenta en unos días o escríbeme por Instagram a @${CONTACT_INSTAGRAM}.`;

/** Al solicitar acceso algunos códigos significan otra cosa que al entrar. */
const REQUEST_MESSAGES: Record<string, string> = {
  signup_disabled: REQUEST_CLOSED,
  email_provider_disabled: REQUEST_CLOSED,
  email_address_not_authorized: REQUEST_CLOSED,
  over_email_send_rate_limit: REQUEST_CLOSED,
  // Así responde Supabase cuando la base rechaza la cuenta por el tope de solicitudes.
  unexpected_failure: REQUESTS_FULL,
  user_already_exists: ALREADY_REGISTERED,
  email_exists: ALREADY_REGISTERED,
};

export function requestErrorMessage(code: string | undefined, status?: number): string {
  return (code && REQUEST_MESSAGES[code]) || authErrorMessage(code, status);
}
