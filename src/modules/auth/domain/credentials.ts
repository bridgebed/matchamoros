import { z } from "zod";

export const emailSchema = z.email("Escribe un correo válido");

export const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "La contraseña es demasiado larga");
