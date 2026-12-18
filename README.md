# ATG Lex (antes PAS Tracker)

Gestión de un estudio jurídico de Argentina: reclamos por choques derivados por productores de seguros (PAS), expedientes judiciales, finanzas y herramientas para escritos.

Tres apps en el mismo sitio, instalables como PWA:
- **Estudio** (`/`): cuenta de Supabase + PIN.
- **Portal de productores** (`/portal`): cada PAS ve sus casos.
- **Cliente** (`/?vista=cliente`) y páginas públicas (`/reclamo`, `/consulta`).

React 18 + Vite 5, Supabase (PostgreSQL con RLS, Auth, Realtime, Storage, Edge Functions) y deploy en Vercel desde `main`.

## Uso

```bash
cp .env.example .env    # completar con los datos de Supabase y EmailJS
npm install
npm run dev             # localhost:5173
bash scripts/check.sh   # lint, compilación, convenciones y pantallas sin login
```

## Documentación
- `CLAUDE.md`: reglas del proyecto (para personas y asistentes).
- `docs/PENDIENTES.md`: lo que sigue abierto.
- `schema.sql` y `sql/`: base de datos y migraciones.
- `docs/biblioteca/`: relevamiento de jurisprudencia, doctrina y normas.
- `docs/archivo/`: historial de cambios y planes cerrados.
