import type { NextRequest } from "next/server";
import { privatePhotoPath } from "@/modules/photos/domain";
import { getPhotoRepository } from "@/modules/photos/server";

/** Entrega la foto de una visita a quien puede verla; el permiso lo revisan las políticas de Storage. */
export async function GET(_request: NextRequest, { params }: RouteContext<"/diario/fotos/[visitId]/[file]">) {
  const { visitId, file } = await params;
  const path = privatePhotoPath(visitId, file);
  const image = path && (await (await getPhotoRepository()).readPrivate(path));
  if (!image) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(image, {
    headers: {
      "Content-Type": image.type,
      // Solo en el celular de quien la vio: el archivo de una foto nunca cambia.
      "Cache-Control": "private, max-age=2592000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
