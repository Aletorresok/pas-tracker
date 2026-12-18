---
name: verify
description: Comprobar un cambio de ATG Lex usándolo como lo usaría una persona (compilado, en el navegador, en PC y celular). Usar antes de dar por terminado cualquier cambio visible o de comportamiento.
---

# Verificar un cambio en ATG Lex

Funciona en una sesión en la nube desde un clon limpio, sin pantalla y sin datos reales: no hay base de prueba, y la de Supabase es la de producción.

## 1. Compilar y levantar
```bash
npm ci                                   # solo si falta node_modules
export VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_ANON_KEY=clave-de-prueba
npm run build && npx vite preview --port 4317 --strictPort &
```
Con estos valores falsos la app carga, pero todo lo que lee o guarda en Supabase falla, sin tocar producción.

## 2. Recorrer lo que cambió
- Pantallas sin login (`/`, `/portal`, `/reclamo`, `/consulta`): `node scripts/pantallas.mjs /reclamo /consulta` las abre en PC (1280×800) y celular (390×844), falla si hay errores de JavaScript y deja capturas en `/tmp/pantallas/`. Miralas con Read.
- Si el cambio está en una de esas pantallas, escribí un script corto de Playwright (`require('playwright')` ya anda) que la use: completar el formulario, tocar los botones, y probar algo que tiene que fallar (un campo obligatorio vacío, un teléfono mal escrito). Sacá una captura de cada paso.
- Pantallas con login (Hoy, Casos, fichas, Finanzas, el portal adentro): acá no se pueden abrir porque piden cuenta. Cubrí la lógica con un script de Node que importe las funciones puras de `src/utils/` y las pruebe con casos reales y bordes (montos en 0, fechas vacías, plazos que vencen hoy). Después buscá la vista previa de Vercel de la rama (conector de Vercel, proyecto `pas-tracker2.0`) y anotá en el PR qué tengo que mirar yo ahí.

## 3. Mostrar el resultado
En el PR y en el resumen final: qué recorriste, qué probaste que tenía que fallar y qué pasó, las capturas relevantes y lo que no se pudo verificar y por qué.
