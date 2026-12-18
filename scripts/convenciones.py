"""Revisa las reglas de CLAUDE.md que se pueden comprobar, solo en las líneas agregadas respecto de main
(el código viejo tiene excepciones a propósito, como el blanco del lienzo de PDF).
Errores (fallan): color hex en componentes, radio en número, emojis en la interfaz.
Avisos (no fallan, los mira la revisión): palabras de costos o promesas en textos públicos."""
import re, subprocess, sys

def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True).stdout

base = ""
for ref in ("origin/main", "main"):
    base = git("merge-base", "HEAD", ref).strip()
    if base:
        break
if not base:
    print("salteado: no encuentro main para comparar")
    sys.exit(0)

# Cambios confirmados y sin confirmar, contra el punto donde la rama sale de main
diff = git("diff", "-U0", base, "--", "src/")
HEX = re.compile(r"""["'`]#[0-9a-fA-F]{3,8}\b""")
RADIO = re.compile(r"""borderRadius:\s*(?:\d|["'`]\d+(?:px)?\s*["'`])""")
EMOJI = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF\u2B50\u2705\u274C]")
PUBLICO = re.compile(r"honorario|gratis|gratuit|sin cargo|sin costo|costo|garantiz|aseguramos que", re.I)
RUTAS_PUBLICAS = ("src/components/publico/", "src/components/portal/")
EXCLUIDOS = ("src/index.css", "src/utils/theme.js")

errores, avisos, archivo, linea = [], [], "", 0
for l in diff.splitlines():
    if l.startswith("+++ "):
        archivo = l[6:] if l.startswith("+++ b/") else ""
    elif l.startswith("@@"):
        linea = int(re.search(r"\+(\d+)", l).group(1))
    elif l.startswith("+") and archivo:
        t = l[1:]
        donde = f"{archivo}:{linea}"
        if archivo.endswith((".jsx", ".js")) and archivo not in EXCLUIDOS and not t.lstrip().startswith("//"):
            if HEX.search(t):
                errores.append(f"{donde}: color hex; usá var(--x), T.*, COLORES.* o alpha()")
            if RADIO.search(t):
                errores.append(f"{donde}: radio en número; usá var(--r-xs|sm|md|lg|xl|pill)")
            if archivo.endswith(".jsx") and EMOJI.search(t):
                errores.append(f"{donde}: emoji en la interfaz; usá <Icono>")
            if archivo.startswith(RUTAS_PUBLICAS) and PUBLICO.search(t):
                avisos.append(f"{donde}: revisar texto público (costos, honorarios o promesas): {t.strip()[:90]}")
        linea += 1

for a in avisos:
    print("AVISO", a)
for e in errores:
    print("ERROR", e)
print(f"{len(errores)} errores, {len(avisos)} avisos")
sys.exit(1 if errores else 0)
