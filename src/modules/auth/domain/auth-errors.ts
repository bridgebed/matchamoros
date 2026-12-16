/** Traduce los códigos de error de Supabase Auth a mensajes claros en español. */
const MESSAGES: Record<string, string> = {
  over_email_send_rate_limit:
    "Supabase ya mandó demasiados correos en la última hora. Espera un rato e inténtalo de nuevo, o usa el último enlace que te llegó.",
  over_request_rate_limit: "Demasiados intentos seguidos. Espera un minuto e inténtalo de nuevo.",
  signup_disabled: "Ese correo no tiene cuenta. Revisa que sea el mismo que diste de alta en Supabase.",
  otp_disabled: "Ese correo no tiene cuenta. Revisa que sea el mismo que diste de alta en Supabase.",
  user_not_found: "Ese correo no tiene cuenta. Revisa que sea el mismo que diste de alta en Supabase.",
  email_address_invalid: "Ese correo no parece válido.",
  email_address_not_authorized:
    "El servidor de correo de Supabase no tiene permiso para enviar a esa dirección. Configura un SMTP propio en Supabase.",
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Tu correo no está confirmado. Confírmalo en Supabase (Authentication > Users).",
  weak_password: "La contraseña es muy débil. Usa al menos 8 caracteres, mezclando letras y números.",
  same_password: "La contraseña nueva es igual a la actual.",
  reauthentication_needed: "Por seguridad vuelve a entrar y cambia la contraseña de inmediato.",
  email_provider_disabled: "El inicio de sesión por correo está desactivado en Supabase (Authentication > Providers > Email).",
};

export function authErrorMessage(code: string | undefined, status?: number): string {
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (status === 429) return MESSAGES.over_email_send_rate_limit;
  return `No se pudo completar${code ? ` (código: ${code})` : ""}. Inténtalo de nuevo en unos minutos.`;
}
