#!/bin/bash
# Verificaciones que tienen que pasar antes de un PR. Las corre el hook al terminar (en la nube) y la CI.
# Uso: bash scripts/check.sh   → termina en 0 si todo pasa, 1 si algo falla.
cd "$(dirname "$0")/.." || exit 1

fallas=()
paso() { echo; echo "── $1"; }

# Dependencias solo si faltan o cambió el lockfile
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  paso "npm ci"
  npm ci --no-audit --no-fund >/dev/null || { echo "npm ci falló"; exit 1; }
fi

# Valores falsos para compilar sin .env (supabase.js corta la carga si faltan)
export VITE_SUPABASE_URL="${VITE_SUPABASE_URL:-http://127.0.0.1:54321}"
export VITE_SUPABASE_ANON_KEY="${VITE_SUPABASE_ANON_KEY:-clave-de-prueba}"

paso "Lint (ESLint)"
npx eslint . --quiet || fallas+=("lint")

paso "Compilación (vite build)"
npm run build --silent >/tmp/build.log 2>&1 || { tail -30 /tmp/build.log; fallas+=("build"); }

paso "Convenciones en lo que cambió"
python3 -I scripts/convenciones.py || fallas+=("convenciones")

paso "Pantallas sin errores (páginas públicas y logins)"
if [[ " ${fallas[*]} " == *" build "* ]]; then
  echo "salteado: la compilación falló"
elif node -e "require('playwright')" 2>/dev/null; then
  node scripts/pantallas.mjs || fallas+=("pantallas")
else
  echo "salteado: Playwright no está instalado (la CI lo instala)"
fi

echo
if [ ${#fallas[@]} -eq 0 ]; then echo "OK: todo pasó"; exit 0; fi
echo "FALLÓ: ${fallas[*]}"
exit 1
