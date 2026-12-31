---
paths:
  - "src/shared/lib/map*.ts"
  - "src/shared/lib/my-location.ts"
  - "src/shared/lib/nominatim.ts"
  - "src/modules/cafes/ui/*pin*.tsx"
  - "src/modules/cafes/ui/location-field.tsx"
  - "src/modules/cafes/ui/locate-address.ts"
  - "src/modules/cafes/domain/maps-address.ts"
  - "src/modules/cafes/ui/use-address-suggestion.ts"
  - "src/modules/directory/ui/directory-map.tsx"
  - "src/modules/directory/ui/use-origin.ts"
  - "src/modules/journal/ui/cafe-picker.tsx"
---

# Mapa y ubicación

- Carga MapLibre siempre con `loadMapLibre()` (`src/shared/lib/map-client.ts`); sin su worker el mapa no aparece. Fuera de ahí importa de `maplibre-gl` solo tipos (`import type`): un import normal mete ~300 KB en todas las páginas del directorio.
- El contenedor se mide con `h-full w-full`: con `absolute inset-0` queda de alto 0, porque el CSS de MapLibre le gana a Tailwind.
- La ubicación del celular se pide siempre con `getMyLocation()` (`src/shared/lib/my-location.ts`).
- Nominatim admite máximo una consulta por segundo y prohíbe autocompletar: se busca al tocar "Buscar", no en cada tecla.
- Nominatim no entiende una dirección completa de Google Maps (colonia, "entre X y Y"): `parseMapsAddress` la separa y `locateAddress` busca cada calle con su código postal y saca la cuadra del cruce.
- El enlace que comparte el celular casi nunca trae el punto, solo el nombre y la dirección. El primer número de su `ftid` (`!1s0x...`) no sirve como coordenada: cae a kilómetros.
- El pin se acomoda en `PinEditor` (`src/modules/cafes/ui/pin-editor.tsx`); la punta de `CenterPin` debe caer justo en el centro del mapa.
