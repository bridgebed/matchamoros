import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Fronteras entre módulos: desde fuera, solo se importa la API pública (index.ts).
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules/*/*", "!@/modules/*/server", "!@/modules/*/domain"],
              message: "Importa el módulo por su index ('@/modules/<modulo>'), su API de servidor ('@/modules/<modulo>/server') o su dominio puro ('@/modules/<modulo>/domain').",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/vendor/**"]),
]);

export default eslintConfig;
