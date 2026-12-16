import type { DirectoryData } from "../domain/types";

/** Lectura pública del directorio (solo cafeterías publicadas). */
export interface DirectoryReader {
  load(): Promise<DirectoryData>;
}
