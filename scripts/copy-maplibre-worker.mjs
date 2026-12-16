// Copia el worker de MapLibre a public/ para servirlo como archivo estático.
// MapLibre v6 calcula la URL del worker relativa a su propio módulo, y eso se
// rompe cuando el bundler empaqueta la librería.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const dist = dirname(require.resolve("maplibre-gl/package.json")) + "/dist";
const target = join(process.cwd(), "public", "vendor");
mkdirSync(target, { recursive: true });
copyFileSync(join(dist, "maplibre-gl-worker.mjs"), join(target, "maplibre-gl-worker.mjs"));
console.log("maplibre-gl-worker.mjs copiado a public/vendor/");
