import { z } from "zod";
import { normalizeInstagram } from "@/modules/cafes/domain";
import { emailSchema, passwordSchema } from "./credentials";

/** Los topes son los mismos que aplica la base de datos en `profiles`. */
export const accessRequestSchema = z.object({
  name: z.string().trim().min(1, "Escribe tu nombre").max(80, "Máximo 80 caracteres"),
  email: z.string().trim().pipe(emailSchema),
  password: passwordSchema,
  instagram: z.string().transform(normalizeInstagram).pipe(z.string().max(60, "Máximo 60 caracteres")),
  note: z.string().trim().max(500, "Máximo 500 caracteres"),
});

export type AccessRequestValues = Omit<z.input<typeof accessRequestSchema>, "password">;
