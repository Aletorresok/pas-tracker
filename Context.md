# ATG Lex (antes PAS-Tracker) — Documento de Contexto General

> Última revisión de estructura: 2026-09-29. Regla de trabajo: **cada cambio se registra acá** (sección "Registro de Cambios").

## 🛠️ Stack
*   **Frontend:** React 18 + React Router 6 + Vite 5. Estilos inline + tokens CSS en `src/index.css` (claro/oscuro con `data-theme`, 4 acentos con `data-accent`: Azul por defecto, Dorado, Borgoña, Grafito). Tipografía: Inter para el texto y Space Grotesk (`--display`) para títulos y cifras grandes. Sin colores hex en componentes: `var(--…)` y `alpha()`.
*   **Backend:** Supabase (PostgreSQL con RLS en todas las tablas, Auth, Realtime, Storage). Credenciales por variables de entorno `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
*   **Deploy:** Vercel, proyecto "pas-tracker2.0" conectado a `Aletorresok/pas-tracker` (producción `pas-tracker20.vercel.app`; preview por rama). El usuario usa la app desde Chrome (PC y celular).
*   **Librerías:** framer-motion (animaciones), jsPDF (escritos y PDF del caso), XLSX (Excel), EmailJS (mails de derivación y de documentación del cliente; `VITE_EMAILJS_*`).
*   **Tres "apps" en el mismo sitio:** app del estudio (`/`), portal de productores (`/portal`) y vista del cliente (`/?vista=cliente`).
*   **App instalable (PWA):** cada una se instala por separado en PC y Android (Chrome/Edge) con su manifiesto (`public/manifest*.webmanifest`, elegido en `index.html` según la ruta). `public/sw.js` no guarda la app en caché (siempre la última versión); solo muestra `public/offline.html` sin conexión. Íconos en `public/icons/`: monograma ATG dorado sobre azul noche (`icono.svg` es la fuente; los PNG se generan desde ahí).

## 📂 Estructura del código (`src/`)

**Entrada y ruteo**
*   `main.jsx` — monta la app con `ThemeProvider` y rutas: `/portal/*` → `Portal.jsx`; el resto → `App.jsx`.
*   `App.jsx` — si la URL es `?vista=cliente` muestra `PortalCliente`; si no, `LoginGate` → `AppPrincipal`: carga datos (`usePASData`), pestañas, buscador (Ctrl+K), ficha abierta desde el buscador, Realtime de casos nuevos, handlers (`handleCasoLocal`, `handleQuitarCaso`, `handleEliminarCaso` (papelera y aviso "Deshacer", sin confirmar), `handleRestaurarCaso`, contactos, backup).
*   `Portal.jsx` — sesión de Supabase Auth del PAS → `LoginScreen` o `PortalHome`.
*   `supabase.js` (cliente) · `constants.js` (`ESTADOS_CASO`, `estadoInfo`, `TIPOS_DOC`, `DOCS_REQUERIDOS_RECLAMO`, estados de honorarios, vistas de contactos) · `index.css` (tokens, temas, reglas de celular).

**Acceso**
*   Links a una ficha: `/?abrir=caso-ID` o `/?abrir=expediente-ID` (`utils/enlaces.js`; los resuelve `App.jsx` y, con la app abierta, llegan por mensaje del service worker).
*   `components/LoginGate.jsx` — cuenta de Supabase (una vez por navegador, solo cuentas en `pas_admins`) + PIN por pestaña; 5 PIN mal = cierra sesión. Exporta `cerrarSesion`.

**Navegación y búsqueda**
*   `components/SidebarNav.jsx` — menú lateral (compu), barra inferior + "Más" (celular), botón Buscar, "Apariencia y backup", cerrar sesión.
*   `components/BuscadorGlobal.jsx` — Ctrl/Cmd+K: casos (asegurado, patente, DNI, siniestro, compañía, PAS) y PAS (cargados + búsqueda en los 51 mil contactos).

**Pestañas del estudio**
*   `TabDashboard.jsx` (**Hoy**) — título con lo que hay para hacer ("Tenés 9 tareas vencidas y 3 para hoy") y filtros Todo/Vencidas/Hoy, Documentación recibida, Nuevos del portal, dos columnas: Para hacer en lista compacta (izquierda) · Por cobrar + Agenda (derecha), y abajo **Mi día** (rutina + prospección). Sin KPIs (están en Finanzas y Análisis).
    *   `dashboard/RecepcionHoy.jsx` · `NuevosPortal.jsx` · `ParaHacer.jsx` (una tarjeta por caso con todos sus pendientes, `TarjetaCaso.jsx`; "Hoy" = vencido y de hoy, "Próximos días y sin plazo" plegado; acciones rápidas Hecho + nueva acción, Posponer, Reiteré hoy) · `CobrosResumen.jsx` · `AgendaHoy.jsx` (14 días) · `MiDia.jsx` (bloques del día con el de ahora resaltado; los ítems medibles se tildan solos: `utils/medidasRutina.js`).
*   `TabCasos.jsx` (**Casos**) — tabla con chips (Activos, Todos, Sin DNI, por estado), orden, filas de dos líneas en celular. Botón **Papelera** (`casos/Papelera.jsx`: casos eliminados de los últimos 30 días con "Recuperar").
    *   `casos/FilaExpandida.jsx` — edición rápida con autoguardado (estado, próxima acción + plazo, DNI, mensaje al cliente, montos) + "Avisar por WhatsApp".
*   `TabProspeccion.jsx` (**Contactos**; la clave interna sigue siendo `prospeccion`) — Sin contactar (orden por defecto: teléfono, alfanumérico; `TabContactos.jsx`, paginado en servidor), Contactados / Descartados (`prospeccion/ListaContactados.jsx`); fila `PASCard.jsx` con botón Registrar (y Mail si no tiene teléfono); registrar contacto `ContactModal.jsx`.
*   `TabClientes.jsx` (**Clientes**) — incluye el acceso al portal (antes pestaña Portal): botón "Link del portal", marca "portal" en la fila y, al desplegar, "Dar acceso al portal" / "Quitar" (`clientes/AccesoPortal.jsx`). Tabla de PAS clientes (en curso, casos, ritmo); fila desplegada con datos del PAS (desde cuándo, compañías), "Resumen del mes" (`clientes/ResumenMensual.jsx`), nuevo caso / PAS manual (`clientes/ModalesCliente.jsx`) y sus casos.
*   `TabAjustes.jsx` (**Ajustes**, abajo del menú) — Rutina (editar), Objetivos, Mis datos, Modelos de escritos, Calendario en el celular.
*   `TabBiblioteca.jsx` (**Biblioteca**) — jurisprudencia, doctrina y normas (tabla `biblioteca`, SQL 46). Segmentado Jurisprudencia / Doctrina / Normas, buscador (sin importar tildes; Escape borra), chips por tema, jurisdicción, resultado ("a favor / en contra / mixto" respecto del reclamante) y Favoritos, con conteos que respetan los otros filtros (filtros en sessionStorage `biblioteca_filtros`). Ficha al costado (en celular, hoja desde abajo): datos, sumario, temas, notas propias, **Copiar cita** (con el año completo y el link), copiar sumario, abrir la fuente, favorito, editar, eliminar. `biblioteca/FormularioBiblioteca.jsx` carga o edita a mano. Lógica en `utils/biblioteca.js` (`filtrarBiblioteca`, `citaBiblioteca`, `TEMAS_BIBLIOTECA`); menú en `menus.itemsBiblioteca`; Ctrl+K: "Biblioteca" y "Cargar fallo, doctrina o norma".
*   `TabHerramientas.jsx` (**Herramientas**; en celular, en "Más") — lista `HERRAMIENTAS` (para sumar una, agregar una entrada; se cargan con `lazy`). Reciben `allCasos`. **Escáner** (`herramientas/Escaner.jsx` + `RecorteEscaner.jsx`: fotos → hoja detectada, enderezada y "Mejorada"/Original/Grises/Blanco y negro → PDF), **Calculadora de plazos** (`CalculadoraPlazos.jsx`, mismo motor que Expedientes: hábiles judiciales o corridos, jurisdicción, gracia, días no contados, conteo día por día, días entre dos fechas), **Intereses y actualización** (`CalculadoraIntereses.jsx`: compara tasa activa BNA, IPC, IPC + 3% e ICL; "Copiar texto" para el escrito; datos en la tabla `indices`), **Modelos de escritos** (`Modelos.jsx`: los textos de "Generar escrito"). **Mis datos** (`MisDatos.jsx` + `utils/estudio.js`: datos del abogado para los escritos, `pas_ajustes` clave `estudio`). **Carta documento** (`CartaDocumento.jsx`: formulario de Correo Argentino con caso opcional, modelos base y propios, vista previa real, imprimir o guardar, ajuste de impresora en mm por compu). **Editor de PDF** (`herramientas/EditorPDF.jsx` + `herramientas/PaginaEstampas.jsx`): juntar PDFs e imágenes, miniaturas, ordenar (arrastrando o con flechas), rotar, sacar páginas, elegir algunas y guardar solo esas, poner firma/sello/imagen sobre una página (arrastrar, tamaño, "Quitar fondo blanco"), comprimir (Media 150 ppp / Fuerte 100 ppp: pasa las páginas a imagen; si no achica, guarda sin comprimir) y "Guardar PDF…" con el explorador de archivos.
*   `TabAnalisis.jsx` (**Análisis**) — chips Resumen (KPIs históricos netos, `analisis/CasosPorEtapa.jsx`, cobros en detalle `dashboard/CobrosPendientesCard.jsx`) / Compañías / PAS / Etapas / Flujo de caja (con `analisis/HonorariosPorMes.jsx`).
    *   `analisis/AnalisisCompanias.jsx` (+ `MargenCompanias.jsx`) · `AnalisisPas.jsx` · `AnalisisEtapas.jsx` · `AnalisisCaja.jsx` · `TablaAnalisis.jsx` (tabla ordenable compartida y fila de indicadores `Kpis`).

**Ficha del caso**
*   `CasoUnificado.jsx` — encabezado fijo, línea de etapas (`caso/EtapasCaso.jsx`), pestañas Resumen / Datos / Montos / Documentos / Bitácora, autoguardado (upsert de un caso), Eliminar (si se abre desde Casos PAS o el buscador), PDF, "Generar escrito". **Ojo:** `.modal-panel` tiene `transform`, así que lo que use `position: fixed` adentro (flotantes, modales) va con `createPortal` a `document.body`.
*   `caso/CasoOverlay.jsx` — abre la ficha encima de cualquier pantalla (marca revisados los casos del portal). Con `onEliminarCaso` muestra "Eliminar" (guarda lo pendiente antes).
*   Resumen: `caso/ResumenCaso.jsx` (próxima acción `CasoProximaAccion.jsx`, mensaje al cliente + "Copiar link del cliente" + `AvisarWhatsApp.jsx`, últimos movimientos, `AgendaCaso.jsx`, números).
*   Datos: `SeccionInfo.jsx` (asegurado, patente, compañía `CompaniaSelector.jsx`, DNI, teléfono) · `SeccionFechas.jsx`. Montos (según la etapa: en reclamo, montos + `HistorialOfertas.jsx` arriba y "Pagos, factura y resultado" plegado; con acuerdo, al revés): `SeccionPagos` · `SeccionMontos.jsx` · `SeccionHonorarios.jsx` · `ResultadoCaso.jsx`. Las ofertas se cargan solo en "Ofertas de la compañía" (no hay campo "Último ofrecimiento").
*   Documentos: `RecepcionCliente.jsx` (guardar lo que mandó el cliente en la carpeta) · `CasoDocumentos.jsx` + `CarpetaLocal.jsx` + `carpeta/ArchivoLocalRow.jsx` (carpeta local con File System Access; vista previa al pasar el mouse `carpeta/ArchivoPreviewFlotante.jsx`; click derecho: Ver / Renombrar / Categorizar como) + `carpeta/GestorPDF.jsx` (botón "Gestor de PDF", aparece con la carpeta vinculada; "Guardar en la carpeta del caso" en un click, o "Guardar como…" con el explorador abierto en esa carpeta).
*   Bitácora: `SeccionTimeline.jsx`. Otros: `ModalGenerarEscrito.jsx`, `PreviewModal.jsx`, `Toast.jsx`, `EstadoSelector.jsx`.

**Portal PAS y vista del cliente** (`components/portal/`)
*   `LoginScreen.jsx`, `CambiarPasswordModal.jsx`, `PortalHome.jsx` (resumen, pestañas En curso / Cobrados / Desistidos / Todos + chips por estado, plazos por compañía), `PortalCasoCard.jsx` (avance, mensaje del estudio, adjuntar, "Generar escrito" con el mismo modal de la ficha, `caso/ModalGenerarEscrito.jsx`), `NuevoCasoModal.jsx` (derivar caso + archivos + mail).
*   `PortalCliente.jsx` — vista del cliente: patente + 3 del DNI, línea de tiempo de 5 pasos, mensaje del estudio (o texto automático de la etapa, `utils/vistaCliente.js`), montos, "Mandanos tu documentación" (un mail por sesión), mediación con link, WhatsApp.

**UI compartida** (`components/ui/`): `Boton`, `Icono`, `EstadoPill`, `PlazoChip`, `CampoMonto`, `BarraAvance`, `MenuContextual` (hook `useMenuContextual`: menú de click derecho en portal), `AvisoDeshacer` (aviso abajo con "Deshacer" que se va solo), `Logo` (monograma ATG en vector, color del acento), `Ilustracion` (carpeta, listo, mensaje, cobro, lupa, libros, actualizar, foto, camino (apaisado): línea en `--sub` + detalle en `--accent`), `VentanaFicha` (armazón de la ficha del expediente), `CabeceraOrdenable` (encabezado de tabla ordenable), `BotoneraForm` (Borrar / Cancelar / Guardar).

**Hooks y contexto:** `hooks/usePASData.js` (carga inicial, paginada de a 1000; contactos por id), `hooks/useRealtimeSync.js`, `hooks/useEsCelular.js` (corte 900 px), `hooks/useInstalarApp.js` (botón "Instalar app": menú Apariencia y backup, cabecera del portal, vista del cliente), `context/ThemeContext.jsx` (tema y acento).

**Utilidades** (`utils/`)
*   `metricas.js` (KPIs, tareas, reclamos quietos, tramos) · `analisis.js` (estadísticas de Análisis: compañías, PAS, embudo, tiempo en estado, flujo de caja) · `estadisticasPas.js` (estadísticas por PAS, ritmo, resumen del mes) · `mensajes.js` (plantillas de WhatsApp, normalización de teléfonos) · `agenda.js` (eventos, Google Calendar) · `subidasCliente.js` (subida del cliente y recepción) · `portalStorageUtils.js` (adjuntos del portal + mails EmailJS) · `storage.js` (guardados puntuales, `marcarRevisado`, `registrarReiteracion`, backup; papelera: `deleteCaso`, `restaurarCaso`, `listarPapelera`) · `formatters.js` (fechas, montos, `primerNombre`) · `theme.js` · `generarEscrito.js` · `exportarCasoPDF.js` · `carpeta.js` (carpeta local: elegir, leer, renombrar, crear) · `pdfManager.js` (Gestor de PDF con `pdf-lib`, import dinámico: combinar PDFs e imágenes, rotar, portada con índice y pie) · `pdfEditor.js` (Editor de PDF: `armarPdf` por páginas con rotación e imágenes encima, `comprimirPdf`, `normalizarImagen` (endereza fotos del celular por EXIF, achica a 2400 px, PNG sigue PNG), `quitarFondoBlanco`, `elegirDestino`/`escribirEn` (explorador de archivos; hay que llamarlo apenas se hace click, antes de armar el PDF), `descargar`) · `pdfjs.js` (`pdfjs-dist` 4.10 con import dinámico: `abrirPdf`, `dibujarPagina`) · `escaner.js` (detectar la hoja: Otsu + mancha clara más grande + 4 puntas; `enderezar` con homografía; filtros dividiendo por la iluminación estimada) · `intereses.js` (cálculos puros: `actualizarIPC`, `actualizarIPCmas3`, `actualizarICL`, `interesTasaActiva`, `METODOS`) · `indices.js` (tabla `indices`: cargar/guardar, pegar desde Excel con fechas y números en formato argentino, actualizar IPC desde ArgentinaDatos e ICL desde la API v4 del BCRA con lectura tolerante; la tasa activa BNA se carga a mano) · `cartaDocumento.js` (posiciones del formulario de Correo Argentino medidas sobre un PDF de preimpresos.com que calza: oficio 612×1008 pt, dos copias a +266,46 pt, cuerpo justificado de 15 renglones; `MODELOS_BASE`, `completarModelo`).

## 🗄️ Base de datos (detalle en `schema.sql`, cambios en `sql/`)
*   **Casos:** `pas_casos` (incluye `patente`, `compania_aseguradora`, `dni_asegurado`, `telefono_asegurado`, `mensaje_cliente` + fecha, `origen`/`revisado_en`, `proxima_accion` + `_vence`, `documentacion` jsonb) · `acciones` (bitácora) · `pas_eventos` (agenda) · `pas_papelera` (SQL 26: casos eliminados, 30 días; `eliminar_caso` / `restaurar_caso`, cron `vaciar_papelera`). SQL 27: `pas_casos.domicilio_asegurado` / `cp_` / `localidad_` / `provincia_asegurado` y `pas_companias.domicilio` / `cp` / `localidad` / `provincia` (los completa la carta documento).
*   **Plazos (SQL 33):** `tipos_plazo` (catálogo) + columnas de aviso en `plazos` + vista `plazos_para_avisar` (la usa `notificar`).
*   **Finanzas por caso (SQL 36):** `gastos.recuperable` / `recuperar_de` / `recuperado_en`, vista `resultado_casos` y tabla `liquidaciones`.
*   **Novedades judiciales (SQL 37):** `expedientes.portal` / `url_portal` / `numero_normalizado` (generado) y tabla `novedades_judiciales` (bandeja en Expedientes; `utils/novedadesJudiciales.js`).
*   **Novedades para el cliente (SQL 35):** `acciones.visible_cliente` + `texto_cliente`; funciones `movimientos_cliente` y `consultar_expediente_cliente` (vista `/?vista=expediente`).
*   **Calendario (SQL 34):** `calendario_tokens` + función `nuevo_token_calendario`; el feed lo sirve la función `calendario`.
*   **Escritos (SQL 32):** `modelos_escrito` + `escritos_generados`; los usan "Generar escrito" y Herramientas → Modelos de escritos.
*   **Auditoría (SQL 31):** `auditoria` (tabla, fila_id, operacion, cambios jsonb, usuario, rol, en) + trigger `auditar()` en las tablas principales; la ve Bitácora → Cambios de datos.
*   **Herramientas (SQL 27):** `indices` (serie ipc | icl | tasa_activa_bna, fecha, valor) · `modelos_carta` · `pas_ajustes` (clave → jsonb; `remitente_estudio`).
*   **Prospección:** `pas_contactos` (~51 mil), `pas_historial`, `pas_derivadores`, `pas_descartados`, `pas_manuales`. **Config:** `pas_margen_companias` (margen de reclamo quieto; `*` = general).
*   **Portal y acceso:** `pas_lista`, `pas_portal_users`, `pas_admins`, `pas_cliente_intentos`, `pas_subidas_cliente`.
*   **Funciones:** `es_admin`, `mi_pas_id`, `plazos_companias`, `consultar_caso_cliente`, `cliente_es_dueno`, `autorizar_subida_cliente`, `subida_autorizada`, `confirmar_subida_cliente`, `documentos_enviados_cliente`, `extras_cliente`. **Triggers:** fecha del mensaje al cliente.
*   **Storage:** `adjuntos` (público por link; cada PAS sube a su carpeta) y `recepcion` (privado; buzón de paso de lo que sube el cliente).

## 🔄 Flujos principales
*   **Derivación:** el PAS deriva desde `/portal` → caso con `origen = 'portal'` + mail → aparece en vivo en Hoy "Nuevos del portal" → al abrirlo queda revisado (el PAS ve "El estudio tomó el caso").
*   **Gestión:** estados del caso, próxima acción con plazo, avisos por WhatsApp, agenda, reclamos quietos, cobros y honorarios.
*   **Cliente:** entra con patente + DNI, ve su avance y sube documentación → un mail por sesión → Hoy "Documentación recibida" → se guarda en la carpeta del caso y se borra de la nube.
*   **Prospección:** contactos del Excel → registrar contacto → deriva / descartado → clientes, con estadísticas y resumen mensual.

## 🧹 Pendientes de mejora (actualizado 2026-10-07)
**Expedientes para cargar (borrador del Drive, carpeta "Causas", 01/10)** — confirmar cuáles siguen en trámite y pasar número, juzgado y jurisdicción:
- Civil: Dorta Vargas Sucesión · Sucesión Lescano / Perez · Bustos Joaquín c/ Sancor Salud · Gaveglio Quiebra · Salomone (ejecución de honorarios) · Vogel Valeria Sucesión · Venier Sucesión.
- Familia: Cafardo Mariana · Godoy Lourdes · Alegre Irene Soledad c/ Rodas Jorge Gabriel s/ Alimentos · Cisternas Eyeralde Ramiro · Atala Micaela s/ Divorcio · Bogado Daiana Soledad.
- Consumidor: Torres Gaveglio c/ BNA · Sanchez Guillermo c/ Telecom.
- Laboral: Zapata Bruno c/ Coop. Nueva Generación Ltda. · Laco Juan Pablo · CEV.

**Demo del portal (08/10):**
- [x] ✅ SQL 48 corrido (08/10): la demo muestra las estadísticas reales.

**Captación directa (07/10):**
- [x] ✅ SQL 47 corrido (08/10).
- [ ] Probar /reclamo en el celular con una consulta real y ver que llegue el mail y aparezca en Hoy.
- Ideas que siguen (propuesta del 07/10): 2C link personal para que el cliente recomiende (`?ref=`), 2D pedido de reseña en Google al cobrar, 2E bandeja con historial de consultas.

**Biblioteca (07/10):**
- [x] ✅ SQL 46 y las tres cargas corridos el 07/10 (99 fallos, 32 doctrina, 23 normas).
- Pendientes del relevamiento (`docs/biblioteca/README.md`, "Huecos que siguen"): plenario Samudio, Vuoto y Méndez de origen, prescripción trienal del tercero como tema central, desvalorización a favor en la CNCiv.
- Ideas que siguen (propuesta visual del 07/10): 1B "Fallos útiles" en la ficha del caso con "Citar" en el escrito; 1C pegar un link de SAIJ/JUBA y armar la ficha.

**Para mostrar la app (anotado 01/10):**
- [x] ✅ **Usuario de demostración** → `/portal/demo` (01/10): login simple, con 5 o 6 casos en distintas etapas y acciones precargadas (bitácora, próxima acción, ofertas, agenda) para mostrar lo útil de la app. **Sin ninguna referencia a la comisión** (no se ofrecen más comisiones a los PAS).
- [ ] **Video de presentación de 1 minuto como máximo** (muchos no van a entrar al sitio): pensar guion y tomas.

**Próximos pasos acordados (29/09):**
- [x] ✅ (07/10, probado por el usuario) **Probar en uso real lo del PR #74** (todo se probó con Supabase simulado): derivar desde el portal con fotos en el celular y "Documentación que mandaste"; Adjuntos del PAS en la ficha; "Presentarme al cliente" con el link; Olvidé mi contraseña con un usuario de prueba; Finanzas (gasto fijo, facturar con número); Rutina y objetivos; recordatorio a interesados.
- [x] ✅ Mails de EmailJS: llegan (confirmado el 07/10).
- [ ] Cargar los 10-15 expedientes reales y revisar si a la ficha de expediente le falta algo (partes, audiencias, honorarios regulados).
- [x] ✅ Objetivos medibles en Análisis → Resumen (01/10).
- [ ] Vista del cliente (patente + DNI): pensarla para que sea más cómoda que escribir por WhatsApp (el usuario todavía la usó poco).
- [x] ✅ Algo básico con PJN / MEV: bandeja de novedades judiciales pegadas a mano (fase 7a, 29/09). Sin scraping ni claves guardadas.
- Regla para los SQL: **menos de 100 líneas por archivo** (si hace falta, partes b, c…); al copiar desde el celular se cortó en la línea 100.
- Misma regla para las Edge Functions: cada archivo **menos de 100 líneas** (el deploy desde el panel falló el 29/09 con "Expected '}', got '<eof>'" en la línea 100). `notificar` = `index.ts` + `base.ts` + `avisos.ts` + `resumen.ts`; `calendario` = `index.ts` + `ical.ts`. En el panel: un archivo por pestaña, mismos nombres.
- [x] ✅ **Plan de funciones nuevas** (`docs/plan-funciones/PLAN.md`) **cerrado el 29/09**: fases 0 a 6 y 7a hechas y publicadas en `main` (SQL 31 a 37). La 7b (búsqueda dentro de los documentos, SQL 38) **se descartó**. Quedan del lado del usuario:
  - [x] ✅ SQL 34 a 45 confirmados corridos el 07/10 (consulta de control: los 10 en `true`, incluidos 39, 40, 41/41b, 42, 43, 44 y 45).
  - [x] ✅ `notificar` y `calendario` desplegadas (07/10). El link del calendario se genera en **Ajustes → Calendario** (se mudó de Herramientas en el PR #88).
  - [ ] Revisar en Herramientas → Calculadora de plazos → Catálogo los plazos que dicen "Revisar norma" y confirmarlos.
- [x] ✅ Sugerir si conviene aceptar un ofrecimiento comparando con lo que pagó esa compañía (07/10, Ficha → Montos → Ofertas).
- [x] ✅ Plan ATG Lex: etapa 7 (vista del cliente para expedientes) ✅ 29/09. Etapa 8 **descartada el 07/10**: no se migra nada de Agenda Legal (el usuario ya tiene lo que necesita); queda fuera de uso.
- [x] ✅ SQL 26 (papelera) y SQL 27 (herramientas): confirmados corridos el 29/09 (consulta `to_regclass`: true y true).

**Para probar en uso real:** ✅ probado por el usuario el 07/10 (carpeta vinculada, derivación desde el portal y mail único).

**Funcionalidades (ideas):**
- [x] ✅ Logo definitivo (monograma ATG macizo, elegido entre las propuestas de Gemini y redibujado en vector).
- [x] ✅ Logo en los PDF (escrito y resumen del caso, en el pie). Encabezado de mail listo en `public/mail/encabezado.png`; falta pegarlo en las plantillas de EmailJS (lo hace el usuario).
- [ ] Notificaciones push: SQL 17 y función `notificar` ✅ (responde la clave, 24/09). Los webhooks del panel fallaron ("schema supabase_functions does not exist"), así que los avisos y el cron van por `sql/2026-09-24_18_avisos_y_cron.sql` (pg_net + pg_cron, con la URL del proyecto). ✅ Prueba recibida en el celular (24/09). SQL 18 corrido con la URL real del proyecto.
- [x] ✅ Que el cliente vea como "✓ Ya lo tenemos" lo que tildaste en el checklist (24/09, requiere SQL 13).
- [x] ✅ Margen de "reclamo quieto" ajustable por compañía (Análisis; 14 días general; SQL 14).
- [x] ✅ Plantilla de EmailJS aparte para la documentación del cliente: `template_beake0i` (en el código; `VITE_EMAILJS_TEMPLATE_CLIENTE_ID` la reemplaza si se carga). Mail probado (07/10).
- [x] ✅ Mostrar al PAS (portal) y al cliente la próxima mediación/audiencia agendada (24/09, requiere SQL 13).
- [ ] F10 · carga del caso desde la denuncia con IA: descartada por ahora (costo).

**Código sin uso:**
- [x] ✅ Borrado el 24/09: `ClienteCards.jsx`, `FiltrosEstados.jsx`, `MisPendientesCard.jsx`, `StatCard.jsx`, `ArchivoRow.jsx`, `utils/categorizarArchivo.js`, `main.js` de la raíz, las funciones de Storage de `utils/carpeta.js`, la lista de archivos "de Supabase" y el botón "Actualizar archivos" de Documentos, `RESULTADOS_CONTACTO` y `EXTENSIONES_VALIDAS`. `TIPOS_DOC` y `DOCS_REQUERIDOS_RECLAMO` viven ahora en `constants.js`.
- [x] En la base: el código ya no usa `pas_casos.recordatorio` ni la tabla `pas_recordatorios`. ✅ Hecho el 24/09 con el SQL 15: copia en `backup_20260924`, notas de `notas_log` (47 casos) pasadas a `acciones`, y borradas esas columnas + `pas_recordatorios`, `aseguradoras`, `casos`, `gestiones_judiciales`. `schema.sql` actualizado (14 tablas).

**Deuda técnica:**
- [x] ✅ Fechas reales: SQL 16 ejecutado el 24/09 (las 6 columnas quedaron `date`; 0 valores sin convertir; copia en `backup_fechas`).
- [ ] IDs de PAS inconsistentes: `pas_contactos.id` es texto; `pas_id` en el resto es integer.
- [x] ✅ ID de PAS manual: se genera en `App.handleAddPasManual` y se descarta si ya existe (antes podía pisar a otro PAS manual).
- [x] ✅ `PortalHome` ya no usa el mail del administrador: pregunta `es_admin()`. (`LoginGate.MAIL_ADMIN` solo precarga el campo, sin riesgo.)
- [ ] PIN 3934 en el código: aceptado como bloqueo rápido; la seguridad real es la cuenta + RLS.
- [ ] Faltan claves primarias/índices documentados en `schema.sql` (el export no los incluyó).

## 📝 Registro de Cambios


### 2026-11-29 — Expedientes con vencimiento a la vista y montos enteros en Casos (rama `arreglos-expedientes-montos`)
*   **Expedientes** (`TabExpedientes.jsx`): la lista solo miraba la tabla `plazos`, así que la fecha de la próxima acción (`proxima_accion_vence`, la misma que llega a Hoy) no se veía y no ordenaba. Ahora "Qué sigue" toma lo que vence antes entre la próxima acción y los plazos/escritos pendientes, con su chip (`PlazoChip` / `ChipPendiente`, o "Sin fecha"), y la lista ordena por eso: con fecha, sin fecha, sin nada.
*   La carátula se ve entera en dos renglones (antes cortada en uno: "APELLIDO C/ …"). Se sacó la columna Estado, que repetía "Activo" en todas las filas: el estado aparece junto al juzgado solo cuando no es Activo. En celular la fila suma el chip y la próxima acción en un renglón.
*   **Casos PAS** (`TabCasos.jsx`): la columna Monto pasó de 14 % a 128 px fijos y "Qué sigue" se queda con el resto. Con la ficha abierta al costado el monto quedaba en ~60 px y se leía "$1.750.0…".
*   Probado contra la base real (solo mirando): 1440 px con y sin la ficha abierta (52 montos, ninguno cortado) y celular a 375 px (sin desborde). `npm run build` sin errores.

### 2026-11-29 — Para hacer: el detalle ya no se aplasta en escritorio (rama `fix-para-hacer-botones`)
*   El arreglo del 25/11 (columna de acciones a `max-content`) dejaba el detalle en ~27 px en las filas con Posponer + Reiteré hoy + WhatsApp: el texto salía letra por letra en vertical y la lista medía 8.315 px. La grilla le daba el espacio libre a los botones antes que al detalle (`1fr` con mínimo 0).
*   `index.css`: el detalle tiene un piso de 200 px (`minmax(200px, 1fr)`), los botones de `.ft-acciones` bajan de renglón si no entran, y las filas pasan a tres renglones con la lista por debajo de 860 px (antes 640). Hoy usa hasta 1200 px y la lista mide ~730 junto a "Por cobrar", así que en escritorio usa siempre la vista en renglones; la de una línea queda para listas más anchas.
*   Probado contra la base real (solo mirando): 1440 y 1920 px, celular (375 px) y la lista forzada a 870 / 1000 / 1200 px. Sin desbordes, con el detalle de al menos 200 px y sin botones sobre el chip del vencimiento.


### 2026-11-14 — Arreglos de la revisión de uso (rama `arreglos-qol`)
*   **Saludo de WhatsApp**: `primerNombre` (`utils/formatters.js`) busca el nombre de pila en una lista de nombres comunes (los casos vienen como "APELLIDO(S) NOMBRE(S)"; si la primera palabra es el único nombre conocido, la toma: "ALAN DIAZ"). Sin coincidencia, saltea el apellido (una palabra más si empieza con partícula, "DELLA GIUSTINA", o si son 4 palabras). Antes tomaba siempre la segunda palabra ("Hola Godoy", "Giustina, tu productor"). La tarjeta de Hoy (`TarjetaCaso.jsx`) usaba la primera palabra ("Hola Guzman") y ahora usa la misma función.
*   **Aviso "sigue en Iniciado… lo ven atrasado"**: `estadoSugerido` (`utils/vistaCliente.js`) sugería "Reclamado" por la fecha de inicio del reclamo, que se carga sola al pasar a Iniciado; ahora mira `fecha_reclamo` (primer pedido de respuesta).
*   **Caso nuevo**: `ModalesCliente.jsx` lo crea con `nro_factura`, `hilo_gmail`, `fecha_pago_comision`, `pago_comision_id`, `tipo_reclamo` e `instancia_ofrecimiento`; sin esas claves la ficha mostraba "falta correr el SQL 28" y escondía el tipo de reclamo hasta recargar.
*   **Sin repetidos**: en Hoy, un segundo Enter mientras guarda "Hecho" ya no anota dos veces (`enCurso` en `TarjetaCaso.jsx`); lo mismo al agregar una oferta (`HistorialOfertas.jsx`), que además se agrega con Enter desde el monto.
*   Probado: `npm run build` y `primerNombre` con nombres reales. ESLint no corrió (falta `@eslint/js` en `node_modules`). **No probado en el navegador.**


### 2026-11-12 — Comprobantes de pago de comisiones a los PAS (SQL 49)
*   **Base** (`sql/2026-11-12_49_comprobantes_comision.sql`): tabla `pas_pagos_comision` (una transferencia: PAS, fecha, monto, nota y ruta del comprobante) y columna `pas_casos.pago_comision_id` (un pago puede cubrir varias comisiones). Carpeta privada `comprobantes` en Storage (`<pas_id>/<pago>/archivo`, 10 MB, PDF o imagen). El PAS solo lee sus pagos y su carpeta; no puede borrar ni cambiar nada.
*   **Estudio**: Clientes → PAS → "Pagos de comisiones" (`clientes/PagoComisiones.jsx`): comisiones por pagar (tildadas) y pagadas sin comprobante, fecha, monto (suma lo tildado), nota y archivo. Al registrar, las comisiones quedan pagadas con la fecha de la transferencia y vinculadas al pago. Abajo, los pagos registrados con "Ver" y borrar. En la ficha del caso (Pagos), con la comisión tildada: "Adjuntar comprobante" o "Ver comprobante". Destildar la comisión la desvincula del pago.
*   **Portal**: en la tarjeta del caso, "Ver comprobante" debajo de "Pagada el …"; en el resumen, la tarjeta "Tus pagos" (fecha, monto, casos que cubre y comprobante). Los links duran 10 minutos (`utils/comprobantes.js`). La demo no muestra nada de esto.
*   Todo aparece recién cuando se corre el SQL 49 (se detecta por la columna `pago_comision_id`).
*   **Portal**: se sacó el aviso "Necesitamos algo de vos" (documentación pendiente) del saludo; Alexis no lo va a usar por ahora.


### 2026-11-11 — Carpeta local: errores claros al crear la carpeta del caso
- `crearCarpetaCaso` (`utils/carpeta.js`) limpia el nombre (`nombreCarpetaSeguro`: sin caracteres prohibidos ni punto o espacio final), toma la fecha con o sin hora, no trata como error cancelar el selector y pide permiso de escritura antes de crear.
- Si falla, `mensajeErrorCarpeta` explica el motivo (permiso de Chrome, nombre inválido, carpeta movida, carpeta de solo lectura) y deja el error original entre paréntesis; además queda en la consola como `[carpeta] crear:`.


### 2026-11-10 — Rediseño, parte 4: página para captar consultas (`/consulta`)
- Nueva página pública `components/publico/PaginaConsulta.jsx` (ruta `/consulta`, acepta `?ref=` y `?tema=`): presentación, WhatsApp, formulario corto con tema (Choque, Alimentos, Divorcio, Sucesión, Consumo, Otro tema), áreas, "Cómo trabajo", "Quién soy" y preguntas. Sin costos ni promesas de resultado. Estilos `.pc-*` en `index.css`.
- La matrícula, la foto y la presentación personal se cargan en la constante `ABOGADO` del archivo; lo que queda vacío no se muestra.
- Usa la misma función `nueva_consulta` (SQL 47, sin SQL nuevo): el tema viaja al principio del relato ("Tema: Alimentos. ...") y `temaDeConsulta` (`utils/consultas.js`) lo separa. En Hoy → "Consultas de la web" se ve el tema y "Pasar a caso" solo aparece en los choques.


### 2026-11-10 — Rediseño, parte 3: vista del cliente y portal del productor
- **Vista del cliente** (`PortalCliente.jsx`): arriba va un bloque de tinta (`.bloque-paso`, tokens `--tinta*`) con "Paso N de 5", un título de una línea (`tituloEtapaCliente` en `utils/vistaCliente.js`), la barra de 5 tramos, el texto de la etapa y la oferta si la hay. Debajo, un bloque verde "Vos no tenés que hacer nada por ahora" (ámbar con botón cuando falta documentación). "El camino de tu reclamo" pasó a ser una lista numerada compacta; Novedades son filas con fecha. El "Mensaje del estudio" ya no lleva borde de color.
- WhatsApp queda fijo abajo (`.barra-wa`) mientras se ve el reclamo; el horario de atención pasó al pie.
- **Portal del productor** (`PortalHome.jsx`): saludo con el resumen en una frase, aviso "Necesitamos algo de vos" cuando hay casos con documentación pendiente (filtra esos casos), casos a la izquierda y resumen/cobros al costado en compu. En `PortalCasoCard.jsx`, nombre en `--display`, textos de 13 px como mínimo y "Enviarle el seguimiento".


### 2026-11-10 — Rediseño, parte 2: Casos y "Qué sigue" en la ficha
*   **Casos**: arriba va un **embudo** (`.embudo`) con el conteo de cada etapa; tocar una etapa filtra la lista y tocarla de nuevo la saca (reemplaza el desplegable "Etapa"). La tabla suma la columna **Qué sigue** (próxima acción, plazo en color y hace cuánto se movió) y ordena por ese vencimiento por defecto: lo más vencido arriba. La compañía y la patente pasan debajo del nombre; se sacaron las columnas Compañía y Últ. mov. (ya no se ordena por ellas; la compañía se encuentra con el buscador). En celular cada caso muestra también su próxima acción.
*   **Ficha del caso**: la próxima acción es el bloque **Qué sigue** (`.que-sigue`), en azul suave, sin el borde lateral naranja.
*   **Hoy**: las filas de Para hacer se acomodan según el ancho de la lista (`@container filas`), no el de la ventana: con la ficha abierta al costado ya no se rompen, y las dos columnas de Hoy pasan a una.
*   Probado con Supabase simulado (1440 px y 390 px, claro y oscuro): Casos, ficha abierta sobre Hoy. **No probado contra la base real.**


### 2026-11-10 — Rediseño, parte 1: estilo general, menú y Hoy
*   Alexis pidió rediseñar toda la app (su vista, el portal y la vista del cliente) y aprobó las maquetas del 10/11. Esta parte cambia la base que usa todo lo demás; Casos, ficha, portal, vista del cliente y la página de consultas van en las partes siguientes.
*   **Colores** (`index.css`): fondo gris muy claro, texto azul noche y un solo azul fuerte como acento (`--accent`). El dorado queda solo en el logo (`--marca`). El verde de WhatsApp es `--wa`. El acento por defecto pasó de dorado a azul; "Dorado" sigue disponible en Apariencia y "Marino" se sacó (quedó casi igual al nuevo por defecto). Modo oscuro actualizado con la misma lógica.
*   **Tipografía**: Inter para el texto y Space Grotesk para títulos (`h1`, `h2`, `.display`) y cifras grandes (`.cifra`).
*   **Botones** (`Boton.jsx`): esquinas de `--r-sm` en lugar de cápsula. Las cápsulas quedan para los filtros (`.chip`) y los plazos (`.plazo`).
*   **Menú** (`SidebarNav.jsx`): pegado al borde izquierdo (ya no es una tarjeta flotante); la pestaña activa va en azul. En celular, la barra de abajo va pegada al borde y marca la pestaña activa con una línea.
*   **Hoy**: se sacaron las cuatro tarjetas de números (`ResumenHoy.jsx`, borrado): el título ahora dice cuántas tareas hay vencidas y para hoy, con filtros Todo / Vencidas / Hoy al lado. **Para hacer** pasó de tarjetas a una lista compacta (`.lista-filas`, `.ft`): entran unas 10 filas donde antes entraban 3. Cada fila: tilde (Hecho), nombre con compañía y patente, qué hay que hacer, plazo, Posponer y WhatsApp al asegurado (si tiene teléfono). **Por cobrar** muestra mi neto pendiente en grande y los casos en filas.
*   Se borraron `ListaTarjetas.jsx`, `TarjetaTarea.jsx` y los estilos `.tc*` y `.stat*`, que ya no se usan.
*   Probado con Supabase simulado en Chrome (1440 px y 390 px, claro y oscuro): Hoy, Casos, portal de demostración, vista del cliente y /reclamo. **No probado contra la base real** ni guardando (Hecho, Posponer) de verdad.


### 2026-10-14 — La app recuerda la carpeta de cada caso
*   Antes la carpeta vinculada se perdía al cerrar la ficha o la app: había que elegirla cada vez (y de ahí salían carpetas duplicadas o con nombres de relleno).
*   `utils/carpetaRecordada.js`: guarda el handle de la carpeta por id de caso o expediente en IndexedDB (`atg-carpetas`) del navegador. **Es por navegador**: en otra PC, otro navegador o el celular hay que vincularla de nuevo.
*   `CarpetaLocal.jsx`: al abrir la ficha vuelve a vincular la carpeta recordada. Si Chrome ya tiene el permiso, lista los archivos solo; si no, muestra "Abrir carpeta" (un toque). Si la carpeta se movió o se borró, se olvida sola. "Vincular carpeta" y "Crear carpeta" la recuerdan; "Desvincular" la olvida.
*   Con la carpeta recordada pero sin permiso, "Guardar" de Documentación recibida pide el permiso en ese mismo toque (el handle ya está vinculado), así que ya no cae a Descargas.
*   Probado en Chrome con Supabase simulado, usando una carpeta del navegador (OPFS) en lugar de una real: guardar, recargar la app, reabrir el caso (vincula sola y lista el archivo), Desvincular (olvida solo ese caso). **No probado con una carpeta real de disco**: el selector de Chrome no se puede automatizar; falta probar el permiso "Abrir carpeta" tras reiniciar Chrome.


### 2026-10-14 — Las próximas acciones de los expedientes llegan a Hoy y al resumen del celular
*   Antes, "Para hacer" solo mostraba los plazos y escritos de los expedientes (tabla `plazos`, sin uso) y el resumen diario solo contaba los casos PAS: la próxima acción de un expediente no aparecía en ningún lado (5 vencidas el 14/10).
*   `utils/expedientes.js`: `tareasDeExpedientes` (expedientes abiertos con próxima acción → tarea "Próxima acción"), `completarAccionExpediente` ("Hecho: …" en la Bitácora del expediente + la próxima) y `posponerAccionExpediente`.
*   `TabDashboard.jsx` las suma a Para hacer (misma tarjeta que los plazos del expediente); `TarjetaCaso.jsx` muestra **Hecho** y **Posponer** también en la tarjeta de un expediente con próxima acción; `ParaHacer.jsx` usa `itemsExpediente` en el click derecho. Tocar la tarjeta abre la ficha del expediente, como antes.
*   `supabase/functions/notificar/resumen.ts`: las tareas vencidas y de hoy cuentan también las de los expedientes abiertos (no finalizados ni archivados).
*   Probado con Supabase simulado: Atrasadas / Hoy / sin plazo, el archivado no aparece, Hecho (nota en la bitácora + próxima acción), Posponer y abrir la ficha. El resumen no se pudo correr acá (sin Deno); la cuenta se verificó con una consulta sobre la base real.
*   ⚠️ **Pendiente del usuario:** redesplegar la función `notificar` (cambió solo `resumen.ts`; en el panel, pestaña `resumen.ts`).


### 2026-10-10 — Arreglo: con la ficha lateral abierta, tocar otro caso lo muestra
*   La ficha (`CasoUnificado`) toma el caso solo al abrirse; con el panel lateral la lista sigue a la vista y tocar otra tarjeta no cambiaba el caso. `CasoOverlay` le pone `key={caso.id}`: al cambiar de caso, la ficha se arma de nuevo.
*   Lo que quedó sin guardar del caso anterior (antes de los 2,5 s del autoguardado) se guarda al cambiar (`CasoUnificado`, efecto al desmontarse que compara con `guardadoRef`).
*   Ese guardado tardío no vuelve a poner el caso anterior en el panel: el `onCambio` por defecto de `CasoOverlay` solo actualiza si el caso abierto es el mismo.


### 2026-10-10 — Ajustes visuales: ancho en monitores grandes, "Vencido" lleno, chips de plazo, Finanzas, cita en serif y portada de /reclamo
*   **Ancho**: las pestañas con tablas o lista + detalle (Casos, Clientes, Análisis, Finanzas, Expedientes, Contactos, Compañías, Biblioteca) usan hasta 1440 px (`.app-content.ancha`, lista `PESTANAS_ANCHAS` en `App.jsx`); Hoy, Herramientas y Ajustes siguen en 1200. Pensado para el monitor del usuario (24", 1920×1080).
*   **"Vencido hace N d"** (`ui/PlazoChip.jsx`): fondo lleno en `--bad` con texto en `--bg` (5,9:1 claro, 5,1:1 oscuro) para distinguirse de "Vence hoy / pronto", que siguen con fondo suave.
*   **Vencido grave** (30 días o más, `DIAS_VENCIDO_GRAVE` en `formatters.js`): `describirPlazo` devuelve `grave: true`; `PlazoChip` y el chip de Hoy (`TarjetaCaso`, clase `.plazo-grave`) suman el ícono `alerta` y van llenos.
*   **Nombres en listas** (`nombrePropio` en `formatters.js`): si el asegurado vino todo en mayúsculas o todo en minúsculas se muestra como nombre propio ("Perez de la Fuente Maria", siglas S.A./S.R.L. intactas); si ya tiene mayúsculas y minúsculas mezcladas se respeta. Solo para mostrar: no toca el dato, los inputs, los escritos ni los mensajes de WhatsApp.
*   **Montos de relleno**: `fmtMoney` muestra "—" para montos entre $0 y $10 (el $1 que se carga para no dejar el campo vacío). El portal usa el mismo `fmtMoney` (re-exportado en `portalTheme.js`).
*   **Portal · etiqueta de estado con explicación**: `EstadoPill` acepta `ayuda` (tooltip + `aria-label`); `PortalCasoCard` le pasa `explicacionEtapaPas(estado)` de `vistaCliente.js` (texto para el PAS, describe sin prometer).
*   **`BarraAvance` con etiquetas**: los pasos hechos llevan check y quedan algo más suaves; el actual va lleno y con el nombre en `--accent-ink`.
*   **Textos de etapa (revisados con Alexis, 24/11)**: Iniciado = el reclamo ya se presentó; Reclamado = ya se pidió respuesta a la compañía (primer pedido de novedades, ventana de 7 a 14 días: `VENTANA_RECLAMO`); con ofrecimiento, se le pasa al cliente con la sugerencia del estudio y decide él; en mediación, si la audiencia (`fecha_mediacion`) todavía no pasó, se dice la fecha; esperando pago, con la fecha estimada (`fechaPagoEstimada`) o "a confirmar". `explicacionEtapaPas(caso)` recibe el caso entero.
*   **`EstadoPill` con `ayuda`** es un botón: al tocarlo abre un globito con la explicación (se cierra tocando afuera o con Escape), así se ve en el celular; con mouse sigue el tooltip.
*   **Atajos en Para hacer** (`TarjetaCaso`, `ParaHacer`): J desde Hoy enfoca la primera fila; con una fila enfocada, J/K o flechas para moverse, Enter abre, H hecho, P posponer, R reiteré hoy, W WhatsApp. Una línea de ayuda abajo (`.atajos-ayuda`, oculta en pantallas táctiles). No actúan si hay una ficha o ventana abierta o si se está escribiendo.
*   **Monto "A definir"** (SQL 50, `sql/2026-11-24_50_monto_a_definir.sql`, ✅ **ejecutado en producción el 2026-11-24**): columna `pas_casos.monto_a_definir`; casilla debajo del monto reclamado en la ficha que calla el aviso "Falta cargar el monto reclamado" sin cargar $1. Las tablas de Casos y Clientes muestran "A definir". El SQL pasa los montos de relleno (< $10) a "A definir" sin monto. Sin la columna, la casilla no aparece.
*   **Nombre y patente al guardar**: al crear un caso (Clientes y portal) y al salir del campo en la ficha, el nombre pasa por `nombrePropio` y la patente por `normalizarPatente` (solo letras y números, mayúsculas).
*   **Hoy · "Tinta y oro" (propuesta visual aprobada, 24/11)**: título grande (`.titulo-hoy`, display) con lo vencido en rojo y aviso si algo pasó los 30 días; **cinta de la semana** (`dashboard/CintaSemana.jsx`: hoy + 6 días, un punto por caso que vence ese día, rojo lo vencido, violeta plazos procesales, dorado cobros, "+N" si hay más de 4; oculta en celular); los filtros Todo/Vencidas/Hoy pasan debajo del título. **Para hacer** suma la banda "Crítico · más de 30 días" (`.banda-critica`) arriba de Vencidas. **Por cobrar**: neto en `.cifra-heroe` con el hilo dorado (`.hilo-oro`, token `--oro` = `--marca`) y una línea de los próximos 30 días (`.linea-cobros`, un punto por cobro con fecha, tamaño según el monto, vencidos al principio en `--warn`). El dorado deja de ser solo del logo: marca la plata y los cierres, uno por pantalla.
*   **Ficha · "Tinta y oro" (24/11)**: nombre en display grande, patente en placa (`.placa`), las etapas (`EtapasCaso`, prop `fechas`) muestran la fecha en que se llegó a cada una. En Resumen, **La negociación** (`caso/NegociacionCaso.jsx`): reclamado contra cada ofrecimiento (de `pas_ofertas`; sin historial, el último cargado) en barras, marca dorada en lo que la compañía suele cerrar y el veredicto en una línea (mismo cálculo que `referenciaOferta`). No aparece sin monto reclamado ni en franquicias.
*   **Casos PAS: tocar un caso abre la ficha completa** (pedido de Alexis, 24/11). Se sacó la fila desplegable (`casos/FilaExpandida.jsx` quedó sin uso) y el ítem "Ver resumen" del menú; la fila abierta queda marcada. **La lista se corre desde 961 px** (antes 1201) y la ficha tiene ancho adaptable (`--ficha-w: clamp(440px, 42vw, 560px)`; ampliada `clamp(540px, 56vw, 820px)`), así nunca tapa la lista.
*   **Portal del productor · "Tinta y oro" (24/11)**: debajo del encabezado, una banda de tinta (`.portal-banda`, tokens `--tinta*`, dorado claro) con el saludo, "N casos en curso." en grande y los números de la cartera (cobrados, derivados y lo que cobraron sus asegurados con el hilo dorado). La tarjeta de resumen del costado queda solo para la comisión (si hay). En las tarjetas de caso, la patente va en placa y la tarjeta ya no recorta (`overflow` visible) para que el globito de la etapa no se corte.
*   **Vista del cliente · "Tinta y oro" (24/11)**: en el bloque del paso (`.bloque-paso`), "Paso N de 5" en mono (`.bloque-paso-paso`), título en display grande, la barra con los pasos hechos más suaves y el actual brillando (`.actual`), y la oferta en un recuadro con número grande y el hilo dorado (`.bloque-paso-oferta`, dorado claro sobre tinta). En "El camino de tu reclamo" los pasos hechos llevan check. **No probado en el navegador** (entrar pide el DNI de un cliente real).
*   **Chips de plazo** de la próxima acción (Hoy / 1 / 3 / 7 / 15 / 30 d) usan la clase `.chip` (mismo hover y estado activo que los filtros), en tamaño compacto.
*   **Finanzas → Resumen del mes** usa `Kpis` (`analisis/TablaAnalisis.jsx`), que suma `colorV` (color del número) y el tamaño adaptable al celular.
*   **Biblioteca**: la cita va en letra serif (`--serif`: Georgia) y en color de texto, en vez de monoespaciada.
*   **/reclamo**: la ilustración `camino` encabeza la portada (por ahora sin foto real).
*   El buscador global (`App.jsx`) abre la ficha con `CasoOverlay ficha/setFicha`.
*   Probado: build, ESLint, contraste medido y captura de /reclamo. Las pantallas con login (Finanzas, ficha, Biblioteca, ancho) no se capturaron.


### 2026-10-10 — Ilustraciones nuevas: camino, mensaje, cobro, lupa, libros y actualizar
*   `ui/Ilustracion.jsx`: sale `auto` (auto con escudo; al usuario no le gustaba: el escudo no se entendía y quedaba de juguete) y entra `camino`: un camino con vueltas y tres etapas, el auto llegando a la bandera (dorada). Idea elegida entre variantes de Gemini y redibujada en vector. Es la primera ilustración apaisada: `ancho: 160` (las demás son 120×120; `size` es el alto).
*   Se usa en el ingreso de la vista del cliente (`?vista=cliente`). Pensada también para la portada de `/reclamo` (pendiente de decidir: ilustración o foto real).
*   Cinco dibujos más (variantes de Gemini elegidas y redibujadas en vector, un solo detalle en dorado): `mensaje` en `/reclamo` al recibir la consulta; `cobro` en la vista del cliente con el caso cobrado ("Cobraste"); `lupa` en las búsquedas sin resultados (Casos, Clientes, Contactos, Biblioteca); `libros` en la Biblioteca vacía; `actualizar` en "Algo falló" / "Hay una versión nueva" (`AtrapaErrores`). Se reusan `carpeta` en Expedientes vacío y `listo` en la bandeja de Novedades vacía. La confirmación "caso enviado" del portal PAS queda con su tilde.
*   Probado: build, ESLint y capturas de los dibujos a 64, 96 y 170 px en claro y oscuro; `?vista=cliente` en la app.


### 2026-10-10 — Limpieza de código: muerto, duplicado y Rutina sincronizada
*   **Rutina sincronizada**: `useRutina` avisa a las otras vistas abiertas (Hoy, Ajustes → Rutina/Objetivos, Análisis) cuando se tilda o se edita algo, y esas recargan; la que avisó no recarga, así el tilde no parpadea. Antes el evento se escuchaba pero nadie lo mandaba. `TabAjustes` usa `cambio` (recarga + aviso) en vez de `recargar`.
*   **Borrado** (sin uso): `dashboard/DashboardBadge.jsx`; `DOCS_REQUERIDOS_RECLAMO`, `ESTADOS_HONORARIOS`, `instanciaLabel`, el campo vacío `emoji` de `ESTADOS_CASO` (`constants.js`); `formatoFecha` (alias de `fmtDate`, también la copia de `generarEscrito.js`), `formatoFechaCarpeta`, `sanitizarNombre` (`formatters.js`); `respuestaLabel` (`ofertas.js`), `quienLabel` (`pelota.js`), `FONT` (`theme.js`), `descargar` (`pdfEditor.js`); imports sin uso de `CasoUnificado` en `App.jsx` y de `CasoProximaAccion` en la ficha; la rama `pas_historial` de `saveStorage`.
*   **`saveStorage`**: las columnas de `pas_casos` salen de la lista `CAMPOS_CASO` (mismo resultado) y derivadores/descartados comparten el código.
*   **Helpers únicos en `formatters.js`**: `haceCuanto` ("hace 5 min", "ayer"; Consultas web y Nuevos del portal) y `bajarArchivo` (descargas de adjuntos PAS, recepción del cliente, backup, copia completa y PDFs; saca las tildes del nombre, que Chrome a veces ignoraba). `exportarCasoPDF` usa `fmtMoney`, `fechaCorta` y `estadoInfo`; la fecha de "Generado el" ahora es la de Argentina (antes UTC).
*   **Componentes compartidos nuevos**: `ui/VentanaFicha.jsx` (fondo sin blur, panel centrado y franja fija con la X: ficha del expediente; la del caso es panel lateral desde el rediseño), `ui/CabeceraOrdenable.jsx` (encabezado ordenable de Casos, Clientes y `TablaAnalisis`; `pista` = flecha ↕ al pasar el mouse, solo en Casos), `ui/BotoneraForm.jsx` (Borrar / Cancelar / Guardar en Gastos, Rutina y Objetivos), `portal/EncabezadoCliente.jsx` (barra de la vista del cliente, reclamo y expediente), `Kpis` en `analisis/TablaAnalisis.jsx` (fila de indicadores de Análisis). `CasoOverlay` acepta `ficha` + `setFicha` y se ocupa solo de `onCambio`/`onClose` (Hoy, Casos, Clientes, Finanzas, Análisis).
*   Probado: `npm run build` y ESLint (variables sin definir / sin uso) sin errores. ~210 líneas menos en `src/`.


### 2026-10-10 — Rediseño, tanda C: la ficha del caso es un panel al costado
*   `CasoUnificado.jsx` ya no es una ventana centrada con telón: es un panel a la derecha (`.ficha-lateral`, 520 px; botón **Ampliar/Achicar** lo lleva a 760 px y se recuerda en `localStorage.ficha_ancho`). Sin telón ni blur: la lista de atrás sigue a la vista y se puede usar. En pantallas de 1200 px o más, `html[data-ficha]` corre el contenido (`.app-main`) y achica el menú lateral a íconos; en pantallas menores el panel se superpone, y en celular ocupa todo el ancho. Escape la cierra (si no hay otra ventana modal encima). Las grillas internas se acomodan por el ancho del panel con `@container ficha`. `CasoOverlay` ya no pone un fondo que tapa la pantalla.
*   Menú lateral en tres grupos (Trabajo · Gente · Estudio); el menú del celular no cambia.


### 2026-10-10 — Rediseño, tanda D: colores de etapa como tokens y sin blur en los telones
*   Los 9 colores de `ESTADOS_CASO` (`constants.js`) pasan a tokens `--e-<estado>` en `index.css`, con variante clara (más oscuros, texto legible sobre blanco) y oscura. Se usan con `var()` o `alpha()` (nunca concatenados con hex). Las etapas siguen mostrándose siempre con su nombre al lado: el color solo ayuda. Se quitó `backdrop-filter` de los telones de todas las ventanas (17 archivos). Pendiente de la tanda D original (cambio paulatino): pasar estilos inline repetidos a clases y eliminar los selectores `[style*=...]` del responsive.


### 2026-10-10 — Rediseño, tanda C (2): adjuntos del PAS, borrado de la nube a elección y lectura de la denuncia en un paso
*   `caso/AdjuntosPAS.jsx`: cada archivo muestra **"Ya bajado" / "Sin bajar"** (se anota en este navegador: `localStorage["adjuntos:bajados"]`, al descargar o guardar en la carpeta). **"Borrar de la nube"** por archivo, y "Borrar de la nube los N ya bajados" para liberar espacio de una vez; siempre con confirmación, y si el archivo no se bajó avisa "Todavía no lo bajaste: si lo borrás, se pierde" (botón "Borrar igual"). Borrar es decisión del usuario: nada se borra solo. Usa `supabase.storage.from("adjuntos").remove` (permiso: policy `admin_archivos`, sin SQL nuevo). Las fotos (casi siempre WhatsApp) van agrupadas en un desplegable con "Descargar las N" / "Guardar las N en la carpeta".
*   **Guardar categorizado:** al guardar en la carpeta, los archivos con nombre reconocible (denuncia, cobertura/certificado, presupuesto, dni, cédula, licencia) se guardan como `DENUNCIA_1.pdf`, `CERTIFICADO_1.pdf`…; el resto conserva su nombre. Se ve antes ("Se guarda como DENUNCIA_N"). Helpers en `utils/adjuntosPas.js` (`tipoSugerido`, `siguienteNombre`, `esImagen`, `borrarAdjuntos`).
*   **"Guardar todo y leer la denuncia"** (si hay carpeta vinculada y un PDF de denuncia o certificado): guarda todo, pasa a la pestaña Datos y deja leída la denuncia (evento `atg:leer-pdfs` que escucha `caso/LeerDocumentos.jsx`); se revisa dato por dato y se toca "Completar".


### 2026-10-10 — Rediseño, tanda B: Hoy ordenado por urgencia
*   Arriba de Hoy, cuatro números (`dashboard/ResumenHoy.jsx`): **Atrasadas** y **Para hoy** filtran la lista de Para hacer (tocar de nuevo o "Ver todo" saca el filtro); **Nuevos** (casos del portal sin abrir) y **Por cobrar** (mi neto pendiente) llevan al bloque correspondiente. "Para hacer" muestra los casos en dos grupos con título, **Atrasadas** y **Hoy** (`.grupo-h`), y plegado abajo lo de próximos días y sin plazo, igual que antes. Las acciones (Hecho, Posponer) ya estaban visibles en cada tarjeta. No cambia ninguna lógica de guardado.


### 2026-10-10 — Rediseño, tanda A: tokens v2 (claridad antes que efectos)
*   Solo CSS global (`src/index.css`), sin tocar la lógica. **Contraste:** `--muted` #7D8392 → #646B7D (≈4,9:1 sobre el fondo; en oscuro #8A91A1) y `--accent` dorado #A6821F → #8F6F14 (texto blanco sobre botones ≈4,7:1; antes ≈3,6:1). **Radios:** 6 · 10 · 14 · 18 · 20 px (antes 8 · 12 · 18 · 24 · 28). **Superficies lisas:** sin vidrio ni `backdrop-filter` en paneles, menú lateral, barra inferior y menú contextual; sin degradados de fondo. **Elevación:** reposo = borde de 1 px (`--sh-1` apenas una línea), `--sh-2` solo al pasar el mouse, `--sh-3` para menús y ventanas. **Movimiento:** 140 ms con `--ease`; `--spring` ya no rebota; las tarjetas, chips y el menú lateral no se desplazan al hover (solo cambian de fondo o borde). **Nada escondido:** el botón de acción de las tarjetas de Hoy y el monto se ven siempre; las acciones de fila (`.solo-hover`) quedan visibles al 60 %.


### 2026-10-10 — Rediseño, paso 1: se saca el tablero y el arrastre
*   Decisión del usuario: el **tablero** (Casos y Expedientes) y **arrastrar** (reordenar listas de Hoy) no se usaban. Se eliminaron `casos/TableroCasos.jsx`, `ui/TableroEtapas.jsx`, `ui/ListaOrdenable.jsx` (reemplazado por `ui/ListaTarjetas.jsx`, lista simple en el orden de vencimiento), el selector Tabla/Tablero de Casos y Expedientes, el asa de las tarjetas, el botón "Restablecer orden" y las dependencias `@dnd-kit/*`. Cambiar de etapa sigue con la ficha, la etiqueta de estado y "Mover a" (`casos/useMoverCaso.jsx`). `localStorage.pas_casos_vista` / `expedientes_vista` / `orden:*` quedan sin uso. Las entradas anteriores de este registro que hablan de tableros y arrastre son historia.


### 2026-10-08 — Demo del portal con las estadísticas reales del estudio (SQL 48)
*   **SQL 48** (`sql/2026-10-08_48_plazos_publicos_porcentajes.sql`): `plazos_publicos()` suma `pct_cobrado`, `pct_ofrecido_adm` y `pct_ofrecido_med` (medianas sobre la base del reclamo: concurrencia = parte del tercero, franquicias afuera, más de 150% = error de carga). Cada dato solo con 3 casos o más.
*   **`/portal/demo`**: con el SQL 48 corrido, "Estadísticas por compañía" muestra los promedios reales (`demoPortal.filasDesdePlazos` arma 3 filas iguales por compañía que dan esos mismos números en `GraficoCompanias`), con la aclaración "Promedios reales de los casos del estudio…". Sin el SQL 48, siguen los inventados de antes. El usuario los veía demasiado altos (93% cobrado, 95% ofrecido en mediación).
*   Probado: SQL 48 en Postgres 16 dos veces (medianas, concurrencia, franquicia y error de carga afuera, umbral de 3); la demo en Chromium con y sin SQL 48.


### 2026-10-07 — Vista del cliente más clara: "Qué sigue"
*   **Tarjeta "Qué sigue"** arriba de todo (`portal/PortalCliente.jsx` → `QueSigue`): qué pasa ahora (`textoEtapaCliente`), la oferta actual cuando hay (una sola vez; antes aparecía en tres lugares), **"Qué tenés que hacer vos"** (`vistaCliente.queHacerCliente`: qué documentación obligatoria falta, con botón "Mandar documentación" que abre la lista y baja hasta ella; o "Por ahora, nada…") y, mientras espera la respuesta, cuántos días lleva el reclamo y una **referencia** de cuánto suele tardar esa compañía (`vistaCliente.referenciaPlazo` con `plazos_publicos` del SQL 47; siempre con "Cada caso es distinto").
*   **Mensaje del estudio** solo si el estudio lo escribió, y justo debajo de Qué sigue. La línea de tiempo muestra la descripción corta de cada paso (lo que pasa ahora ya está arriba). Sin textos de costos.
*   Probado en Chromium con Supabase simulado: documentación pendiente, reclamo presentado y con oferta + mensaje; celular y compu, claro y oscuro; sin errores ni desbordes.


### 2026-10-07 — Captación directa: página pública /reclamo y consultas en Hoy (SQL 47)
*   **`/reclamo`** (`publico/PaginaReclamo.jsx`, ruta en `main.jsx`, sin cuenta): "¿Chocaste y no fue tu culpa?", cómo funciona en 3 pasos, **"¿Cuánto tarda tu compañía?"** con medianas reales (función `plazos_publicos`: solo compañías con 3 casos o más, sin datos de casos puntuales), formulario corto (nombre, WhatsApp, patente, fecha, compañía del otro auto, lesionados, qué pasó), agradecimiento con "Mandar fotos por WhatsApp" y preguntas frecuentes para el cliente. Acepta `?ref=origen` (ej. `/reclamo?ref=instagram`) y lo guarda con la consulta.
*   **SQL 47** (`sql/2026-10-07_47_consultas_web.sql`): tabla `consultas` (RLS solo administrador; entra en la copia de seguridad), `nueva_consulta()` para la página (valida nombre y teléfono; freno: 3 por día por teléfono y 40 por hora en total) y `plazos_publicos()`.
*   **Aviso por mail** con la plantilla de derivaciones de EmailJS (`utils/consultas.js`).
*   **Sin referencias a costos** (07/10, pedido del usuario: adaptarse al Código de Ética): se sacó "en la etapa administrativa no te cuesta nada" y la pregunta "¿Cuánto me cuesta?" de /reclamo, y "¿Cuánto le cuesta a mi cliente?" de la demo del portal. Regla en `CLAUDE.md`.
*   **Hoy → "Consultas de la web"** (`dashboard/ConsultasWeb.jsx`): WhatsApp con mensaje armado (la marca como contactada), **Pasar a caso** (caso directo en el PAS "Sin Pas", en Documentación pendiente, con la nota de lo que contó; abre la ficha) y Descartar. Se recarga al volver a la pestaña.
*   Probado: SQL 47 en Postgres 16 dos veces (medianas, umbral de 3 casos, desistidos afuera, validación y freno); la página y la tarjeta en Chromium con Supabase simulado (celular y compu, claro y oscuro, envío con error y con éxito, pasar a caso), sin errores ni desbordes.


### 2026-10-07 — Biblioteca: jurisprudencia, doctrina y normas (SQL 46)
*   **Pestaña nueva Biblioteca** (menú lateral, entre Compañías y Herramientas; en celular, en "Más"). Ver `TabBiblioteca.jsx` en la estructura.
*   **SQL 46** (`sql/2026-10-07_46_biblioteca.sql`): tabla única `biblioteca` (tipo fallo / doctrina / norma, temas `text[]` con índice GIN, resultado, sumario, url, notas, favorito, origen relevamiento / manual, `clave` única para no cargar dos veces lo mismo), RLS solo administrador. Entra en la copia de seguridad completa.
*   **Carga inicial**: el relevamiento verificado por Cowork en SAIJ, JUBA y la CSJN (`docs/biblioteca/`, rama `biblioteca-relevamiento`) → `datos_2026-10-07_biblioteca_1/2/3.sql`, generados con `docs/biblioteca/generar_sql.py` (archivos de menos de 100 líneas; `on conflict (clave) do nothing`). Para una tanda nueva: actualizar los JSON y volver a correr el generador.
*   Probado: SQL 46 y las tres cargas en Postgres 16, dos veces (99 / 32 / 23, sin duplicados); la lógica con los datos reales (filtros, búsqueda sin tildes, cita); la pestaña en Chromium con Supabase simulado: filtros (franquicia + Corte Suprema = 7), búsqueda, favorito, copiar cita, cargar un fallo nuevo, Doctrina, celular en modo oscuro, sin errores ni desbordes.


### 2026-10-07 — Agenda Legal descartada
*   No se migra nada de Agenda Legal (repo `Aletorresok/CalendarioLegal`, Supabase propio): el usuario ya tiene lo que necesita en ATG Lex. Queda sin uso; apagarla (cron de mail en Vercel, archivar el repo, pausar su proyecto de Supabase) lo hace el usuario cuando quiera.
*   `README.md`: fuera las referencias a la sincronización con AgendaLegal (`sync.js` ya no existía).


### 2026-10-07 — Confirmaciones del usuario y video para PAS
*   Confirmado en producción: mails de EmailJS, funciones `notificar` y `calendario` desplegadas, y lo pendiente de probar en uso real (PR #74, carpeta vinculada, derivación desde el portal).
*   Video de presentación para PAS (49 s, vertical, sin voz): grabado sobre `/portal/demo` con el guion de 8 partes (gancho, propuesta, derivar, seguir, mensaje para el cliente, plazos por compañía, costo, cierre con `atglex.com.ar/portal/demo`). No está en el repo.
*   Biblioteca: el relevamiento está en la rama `biblioteca-relevamiento` (`docs/biblioteca/`: 76 fallos, 19 doctrina, 20 normas, 13 a revisar; tema nuevo "suma asegurada"). Pedido de la segunda tanda armado para Cowork (07/10).


### 2026-10-07 — Ofertas: ¿conviene aceptar?
*   **Ficha → Montos → Ofertas de la compañía** (`caso/ReferenciaOferta.jsx`): si el último ofrecimiento está sin responder o con contraoferta, debajo de la lista aparece una referencia que lo compara con lo que **esa compañía cerró** en los otros casos del estudio: lo cobrado por el asegurado o, si todavía no cobró, lo acordado, en % de la base del reclamo (mediana).
*   Veredicto: **En línea** (la oferta llega a la mediana: aceptar es razonable), **Cerca** (hasta 10 puntos menos: pedir una mejora chica) o **Por debajo** (pedir reconsideración). Dice hasta cuánto suele llegar en pesos (la mediana aplicada a este reclamo) y, si hay casos con más de una oferta, cuánto suele subir la compañía entre la primera y la última.
*   Con menos de 3 casos cerrados de la compañía no da veredicto (muestra lo que hay). Concurrencia: se mide sobre la parte del tercero; franquicia: avisa que se paga entera. Quedan afuera desistidos, el propio caso y cierres de más de 150% (error de carga).
*   `utils/referenciaOferta.js`: `referenciaOferta` (cálculo puro, usa `baseReclamo` y `mediana` de `analisis.js` y `subaOfertas`) y `datosCompania` (casos de la compañía y sus ofertas desde Supabase, al abrir la ficha). Sin SQL nuevo.


### 2026-10-06 — Número de factura con sus ceros; facturas 0063 a 0066
*   `normalizarFactura` (`utils/formatters.js`): al salir del campo de número de factura (ficha del caso, Honorarios, y Finanzas → Facturación, también al apretar "Facturar") completa el formato ARCA: "64" → `0001-00000064`, "1-65" → `0001-00000065`, "0001-0000064" → `0001-00000064`. Lo que no sean solo números queda como está.
*   Facturas 0063 (Villena), 0064 (Della Giustina), 0065 (Leiva) y 0066 (Guzmán Zulema) con `sql/datos_2026-10-06_carga_facturas_63_66.sql` (la 64 y la 65 estaban cargadas con dígitos de menos; corrido el 06/10).
*   `sql/datos_2026-10-05_atala_aportes_caja.sql`: expediente MG-3846-2026, aportes a la Caja y escrito del 05/10.


### 2026-10-05 — Portal: errores de carga visibles y limpieza de variables sin uso
*   **Portal del PAS (`portal/PortalHome.jsx`):** si el usuario no está vinculado a un productor, ahora se ve un aviso con "Escribir al estudio" (WhatsApp) y "Salir"; antes quedaba un portal vacío sin explicación. Si falla la carga de casos (conexión, permisos), aviso con **Reintentar** en vez de mostrar el caso de ejemplo como si no tuviera casos.
*   Limpieza: imports, props y variables que no se usaban (`App.jsx`, `CasoUnificado.jsx`, `GraficoCompanias`, `CompaniaSelector`, `EstadoSelector`, `DialogoEtapa`, `Toast`, `ModalesCliente`, `estadisticasPas.resumenDelMes`). Sin cambios visibles.


### 2026-10-05 — jsPDF 2.5.2 → 4.2.1 (seguridad)
*   `npm audit` marcaba jsPDF como **crítico** (y DOMPurify, que viene con jsPDF, como moderado). Se actualizó a 4.2.1; con eso desaparecen los dos avisos.
*   Probado generando con las dos versiones la carta documento, el escrito con membrete, el PDF del caso y `generarEscrito`: salen **idénticos** (sin contar la fecha de creación). También se generó en el navegador con el servidor de desarrollo.


### 2026-10-04 — Auditoría UX, tandas 2 y 3: cambio de etapa, filtros, compañías, novedades y Ctrl+K
*   **Casos al día sin recargar:** el canal de tiempo real de `pas_casos` en `App.jsx` ahora escucha altas, cambios y bajas (antes solo altas). Al volver a la pestaña después de 2 min o más se traen los casos de nuevo (`usePASData.refrescarCasos`), por si el tiempo real se cortó.
*   **Cambio de etapa con sus datos (`caso/DialogoEtapa.jsx`, mismo diálogo en la ficha, la fila desplegada, el tablero y la tabla):** Esperando pago pide fecha de pago y monto acordado (la fecha ajusta `plazo_pago` para que firma + plazo dé esa fecha, que es lo que usa Hoy); Cobrado pide lo que cobró el asegurado y la fecha; Desistido pide el motivo (va en la bitácora: "Pasó de X a Desistido: motivo"). **Volver a una etapa anterior** muestra los datos de etapas posteriores para borrar (fechas tildadas; montos y plazo sin tildar). Lógica en `flujoEstados.js` (`datosQueSobran`, `esRetroceso`, `pideDialogoEtapa`).
*   **Mover sin abrir la ficha (`casos/useMoverCaso.jsx`):** lo usan el Tablero y la Tabla. "Mover a" en el menú de la Tabla y del Tablero con todas las etapas (incluidas Cobrado y Desistido). En la Tabla, tocar la etiqueta de estado abre "Mover a". La próxima acción sugerida y el aviso al cliente salen en un cartel flotante abajo a la derecha, sin correr la pantalla.
*   **Filtros de Casos:** cada número cuenta con los otros filtros puestos y lo que daría 0 se atenúa; el encabezado dice "21 de 38 activos"; "Limpiar (n)" vuelve a Activos sin búsqueda ni orden; Escape o la × borran la búsqueda; los filtros se recuerdan al ir a otra sección (sessionStorage `pas_casos_filtros`). Encabezados con flecha ↕ que se marca al pasar el mouse; los casos sin monto van siempre al final.
*   **Compañías:** columnas Razón social, CUIT (ancho fijo), En curso y Total; botones de copiar al pasar el mouse y **"Para escrito"** (`textoParaEscrito` en `companias.js`: razón social, CUIT y domicilio en una línea; también en el menú). "Completa" ya no se muestra (solo lo que falta) y el chip "Ficha incompleta" aparece solo si hay alguna.
*   **Pegar novedad:** el botón lee el portapapeles (si el navegador da permiso; si no, se pega a mano), el expediente se elige con un buscador (carátula, número, juzgado o cliente) en vez de la lista, y con el expediente identificado "Guardar e integrar" abre directo la integración.
*   **Ctrl+K con herramientas y acciones:** calculadora de plazos, intereses, carta documento, editor de PDF, escáner, pegar novedad, nueva compañía, modo oscuro e ir a cada sección (`accionesBuscador` en `App.jsx`). `TabHerramientas` acepta `abrir` y `TabExpedientes` `pegarNovedad`.
*   Menú del caso: "Copiar link de la vista del cliente" pasa al grupo de copiar.


### 2026-10-03 — Auditoría UX, tanda 1: errores que confunden o pisan datos
*   **Sale "PAS dormido"** (a pedido del usuario: no le sirve). Se quitó de `estadisticasPas` (`dormido`, `umbralDormido`), de Clientes (columna Ritmo y fila desplegada), de Análisis → PAS, de la frase del objetivo "PAS derivando" (`pasDormidos`) y de la rutina por defecto ("Llamar a los PAS dormidos"; si ya la tenés cargada, se borra desde Ajustes → Rutina). El **Ritmo** queda.
*   **Mi día:** lo que tildás queda tachado 5 s en su lugar (se puede destildar) y recién después se va; la lista ya no se corre debajo del mouse. "Ver hechos (n)" muestra todo lo tildado, también lo que se tildó solo, para destildarlo.
*   **Ficha del caso: Escape la cierra** (guarda antes). Si estás escribiendo, el primer Escape sale del campo; si hay un menú o una ventana encima (vista previa, generar escrito, compañía), Escape es de ella.
*   **Eliminar caso sin `confirm()`:** va a la papelera y el aviso "Deshacer" alcanza.
*   **Pegar novedad reconoce los números de la MEV:** `expedienteDelTexto` compara en forma "número/año" (sin ceros, sin puntos, año en 4 cifras). Antes "MG-6061-2024" nunca coincidía porque se exigía una barra. En el texto acepta "6061/2024", "45.678/23" y, con guion, "MG-6061-2024" / "6061-2024" (solo con año de 4 cifras, para no confundir teléfonos ni fechas). Ya no usa la columna `numero_normalizado`.
*   **Restaurar backup** pide confirmación mostrando fecha, cuántos casos trae y cuántos hay hoy; avisa si el archivo no es un backup válido o es una copia completa.


### 2026-10-03 — Demo del portal: preguntas frecuentes; estadísticas solo de compañías con datos; mensajes sin comisión
*   **Preguntas frecuentes** al final de `/portal/demo` (`portal/PreguntasDemo.jsx`, desplegables + "Quiero mi acceso"): qué casos toman (todo reclamo al tercero, lesiones incluidas, e incumplimientos de la propia compañía), qué hace el PAS, cuánto tarda, qué pasa si ofrecen poco, zona (CABA y Provincia de Buenos Aires) y cómo pedir el acceso. Sin mención a comisión.
*   **Estadísticas por compañía**: solo aparecen las compañías con algún dato; un reclamo iniciado que todavía espera el ofrecimiento ya alcanza. Esos reclamos se muestran en "Días hasta ofrecimiento" ("Hay reclamos esperando hace N días"; si ninguno fue respondido, "+N días"). En el portal, la nota técnica se reemplaza por una para el PAS.
*   **Mail de presentación y recordatorio a PAS** (`utils/mensajes.js`): sin la oferta de comisión y sin "sin llamarme" (el PAS sigue el caso desde el portal o escribe).
*   **Portal (real y demo)**: la tarjeta del caso dice "Mensaje para tu cliente" (antes "Mensaje del estudio": es el texto que el PAS le reenvía al cliente); las pestañas Cobrados y Desistidos no aparecen si están vacías; "Próximos cobros" muestra lo que cobra el cliente (acordado o último ofrecimiento) y, si hay, la comisión debajo.
*   **Solo en la demo**: sin "Generar escrito"; sin "Consultar al estudio" en cada caso (el acceso se pide arriba y al final); "Pasale el seguimiento al cliente" abre WhatsApp sin destinatario (los teléfonos son inventados); aviso de arriba más corto.
*   Datos actualizados: los domicilios de 18 compañías (`sql/datos_2026-10-03_domicilios_companias.sql`, corrido).


### 2026-10-03 — Estadísticas por compañía: instancia del ofrecimiento, concurrencia/franquicia e incumplimientos (⚠️ requiere SQL 45)
*   **SQL 45** (`sql/2026-10-03_45_instancia_tipo_reclamo.sql`): `pas_ofertas.instancia` y `pas_casos.instancia_ofrecimiento` (administrativa por defecto / mediación / juicio); `pas_casos.tipo_reclamo` (culpa_tercero / concurrencia / franquicia) y `porcentaje_culpa` (% a cargo del tercero; vacío = 50); `pas_companias.instancia_habitual`. Carga inicial: ofertas desde la fecha de mediación o juicio pasan a esa instancia; Río Uruguay queda con mediación como habitual y sus ofertas en mediación. `plazos_companias()` (portal) suma montos, instancia, tipo y datos de pago.
*   **Cuadro "Estadísticas por compañía"** (`GraficoCompanias.jsx`, cálculo en `cuadroCompania()` de `utils/analisis.js`): vuelve arriba de Análisis → Compañías y sigue en el portal. Suma **incumplimientos** (pagos tarde + vencidos sin pagar) con los días de demora en promedio, y el **% ofrecido en cada instancia** (solo las instancias en que esa compañía ofreció). Promedios.
*   **Tabla de Análisis → Compañías**: una columna "% en admin. / mediación / juicio" por instancia con datos (mediana de la última oferta de cada instancia); debajo del nombre, cuántas concurrencias y franquicias tiene.
*   **Base de los %** (`baseReclamo()`): en concurrencia, lo reclamado × % de culpa del tercero; las franquicias quedan fuera de % ofrecido y cobrado (se pagan enteras), pero cuentan en plazos e incumplimientos. "¿Conviene ir a mediación?" agrupa por la instancia marcada (antes se deducía de las fechas). La proyección usa la misma base (franquicia = lo reclamado).
*   **Dónde se carga**: Ficha del caso → Montos: "Tipo de reclamo" y % de culpa; cada oferta del historial tiene su instancia (la nueva viene con la del estado del caso o la habitual de la compañía) y la del último ofrecimiento se copia al caso. Ficha de la compañía → Condiciones: "Instancia habitual de los ofrecimientos".
*   Sin el SQL 45 no aparecen los campos nuevos y todo sigue como antes (la instancia se deduce de las fechas).


### 2026-10-02 — Ficha del caso: completar desde la denuncia (Provincia Seguros)
*   **"Completar desde la denuncia"** en la pestaña Datos (`caso/LeerDocumentos.jsx`): botón "Leer PDF" o arrastrar uno o varios PDF. Muestra una tabla dato / en la ficha / leído; los vacíos vienen tildados, los que ya tenían otro valor no (para revisar). Nada se guarda hasta "Completar".
*   **Lectores** en `utils/lectores/` (`textoPdf.js` arma los renglones con pdf.js; `index.js` tiene la lista `LECTORES` y `proponer()`). `provincia.js` lee la **denuncia** (siniestro, póliza, DNI y domicilio del titular, vehículo con motor y chasis, conductor, fecha, hora, lugar, relato, testigos, comisaría, tabla de terceros), el **certificado de cobertura** (vigencia, productor, cobertura, domicilio) y la **carta de franquicia** (va a observaciones: daños, franquicia y a cargo de Provincia). Para sumar otra compañía: un archivo igual y agregarlo a `LECTORES`. Sin IA.
*   Si el titular no es el asegurado del caso, va a "Titular de la póliza"; si conducía otra persona, a "Conductor". Teléfonos y DNI se comparan por dígitos.
*   La pestaña Datos suma domicilio del asegurado (CP, localidad, provincia, del SQL 27), N° de motor y de chasis; "Datos para cargar el reclamo" los incluye. Los grupos se abren solos cuando se completan.
*   Probado con las denuncias de Alemis, Blanco y Briozzo, el certificado y la carta de franquicia de Blanco: coincide con lo relevado en el Excel. El PDF de Provincia pierde algunas letras acentuadas en la tabla de terceros ("Andr s"): se ve en la tabla para corregir.


### 2026-10-02 — Ficha del caso: datos del siniestro para cargar los reclamos (SQL 44)
*   **SQL 44** (`sql/2026-10-02_44_datos_siniestro.sql`): `pas_casos` suma `cia_propia`, `nro_siniestro_propio`, `poliza_propia`, `productor_poliza`, `cobertura`, `vigencia_desde`/`_hasta`, `titular_poliza`, `conductor_nombre`/`_dni`/`_tel`, `hora_siniestro`, `tercero_conductor`, `tercero_cia`, `observaciones_siniestro`.
*   **Pestaña Datos** (`caso/SeccionInfo.jsx` + `utils/datosSiniestro.js`): debajo de los datos de siempre, grupos plegables (abiertos si tienen algo): **El hecho** (hora, lugar, relato), **Póliza del cliente** (compañía, N° de siniestro/denuncia en su compañía, póliza, cobertura, vigencia, productor, vehículo), **Titular y conductor** (vacío = el asegurado), **Tercero** (N° de siniestro en la compañía reclamada, compañía según la denuncia, titular, DNI/registro, contacto, conductor, vehículo, dominio) y **Observaciones**. Muestra columnas que ya existían y no tenían pantalla (`nro_siniestro`, `ubicacion`, `relato`, `vehiculo`, `tercero_*`, `vehiculo_tercero`, `dominio_tercero`).
*   Aviso **"Revisar compañía"** si la compañía del tercero según la denuncia no coincide con la compañía reclamada.
*   **Datos para cargar el reclamo**: lista de lo que tiene dato con "Copiar" en cada renglón y "Copiar todo" (texto para pegar en el formulario de la compañía o en un mail).
*   Si el SQL 44 no se corrió, los campos nuevos no aparecen (la ficha lo avisa) y no se rompe el autoguardado.
*   **Carga del Excel** "Siniestros - datos sin campo en app" (35 casos): `sql/datos_2026-10-02_carga_datos_siniestro.sql`. Busca cada caso por el nombre del asegurado, primero muestra el control (1 caso por fila) y solo completa lo vacío.


### 2026-10-02 — Carta documento: la firma va debajo del texto y se respetan los párrafos
*   Comparado con otra carta de preimpresos (Guariello c/ RUS, 21 renglones): preimpresos **respeta los párrafos** y ubica la **firma 5,5 renglones debajo del último renglón**. Ahora la app hace lo mismo (los mismos cortes de renglón y la firma a la misma altura). Con textos de hasta 12 renglones la firma queda donde estaba.
*   "Respetar párrafos" viene tildado; destildado, el texto va en un bloque con tres espacios entre párrafos (entra más).
*   Máximo **25 renglones** (antes 15): la firma termina a unos 297 mm del borde superior, lejos del recuadro de certificación de Correo. Se recortan los espacios sobrantes de la firma.


### 2026-10-02 — Carta documento: mismo formato que preimpresos.com
*   Comparada número por número con un PDF de preimpresos.com que calzó en el formulario (CD Gavilán Duarte c/ Providencia): las posiciones ya eran iguales; cambia cómo se arma el texto.
*   **Cuerpo en un solo bloque justificado**, como preimpresos: cada punto y aparte se escribe en el mismo renglón con tres espacios. La justificación reparte el sobrante entre todos los espacios. Opción **"Respetar párrafos"** para cortar renglón en cada párrafo.
*   **Nombre en dos renglones con criterio:** si entra, va entero en el primero; si no, se corta antes de "Compañía", "Cooperativa", "Sociedad", "Mutual", "Seguros", "S.A.", etc. ("PROVIDENCIA / COMPAÑÍA ARGENTINA DE SEGUROS"). Con **`|`** se elige el corte a mano (no aparece en la firma ni en el nombre del archivo).
*   **Letra fija** (10 / 8 en localidad y provincia, como preimpresos): ya no se achica; si un dato no entra en su casillero, la pantalla avisa cuál. El corrimiento general en mm queda como estaba.


### 2026-10-02 — Para hacer: lo marcado como hecho ya no queda vencido
*   **Problema:** "Hecho" resolvía solo la próxima acción; si el caso tenía además un aviso automático vencido ("Reclamo quieto", "Pedir respuesta", "A la firma", "Fecha de pago"), la tarjeta seguía en rojo. Con "Hecho, sin nueva acción" el reclamo quieto volvía al instante.
*   **Ahora:** esos cuatro avisos se callan mientras el caso tenga una próxima acción con plazo de hoy en adelante (antes solo el reclamo quieto). La **prescripción** aparece siempre. `metricas.tareasPendientes` marca esa acción con `callaAviso`.
*   En una tarjeta con avisos, "Hecho" pide la próxima acción **con fecha** (no se ofrece "Hecho, sin nueva acción" y no deja guardar sin fecha o con fecha pasada) (`dashboard/TarjetaCaso.jsx`).


### 2026-10-01 — Demostración del portal de productores (/portal/demo)
*   **`/portal/demo`**: el portal del PAS con 6 casos inventados (doc. pendiente, reclamado con bitácora, con ofrecimiento y mensaje, en mediación con fecha, esperando pago con fecha estimada, cobrado), sin cuenta y **sin tocar la base**. Sin comisión. Las fechas son relativas a hoy (`portal/demoPortal.js`). Las estadísticas por compañía del demo son inventadas y moderadas (~1 mes al ofrecimiento, ~2 meses al cobro, ~90% cobrado) y lo aclaran al pie (prop `aclaracion` de `GraficoCompanias`).
*   Arriba, aviso "Demostración" con **"Quiero mi acceso"** (WhatsApp al estudio). En la demo, "Derivar caso" no guarda (avisa), no se sube documentación, "Consultar al estudio" pide el acceso y "Salir" vuelve al login. `PortalHome`/`PortalCasoCard`/`NuevoCasoModal` reciben `demo`; `Portal.jsx` detecta la ruta.
*   Reemplaza a las cuentas de prueba del portal (se borran a mano en Supabase → Authentication).
*   Probado en Chromium (celular): sin pedidos a Supabase, ninguna mención a comisión, derivar avisa sin guardar.


### 2026-10-01 — Portal PAS: la comisión solo aparece si hay, y un solo "Próximos cobros"
*   **Resumen del portal** (`PortalHome.jsx`): "Tu comisión cobrada" solo cuando hay comisión cobrada; "Por pagarte" solo si hay comisión pendiente. Un PAS sin comisiones cargadas no ve ninguna referencia a la comisión (en la tarjeta del caso ya se mostraba solo con monto). Se sacó la línea "Próximo cobro" del resumen: queda la tarjeta "Próximos cobros".
*   Revisión del portal y la vista del cliente (01/10, decisiones del usuario): "Generar escrito" del portal queda (ya genera solo el reclamo extrajudicial). "Reclamado hace N días" pasa a "Reclamado · último movimiento hace N días": toma lo más nuevo entre la bitácora visible para el PAS y `fecha_ultimo_movimiento` / `fecha_ultimo_reclamo` (reiteraciones y próxima acción, que son internas). Patente y DNI siguen opcionales al derivar. Derivar con fotos y el mail al estudio ya están probados en uso real; "Olvidé mi contraseña" queda para más adelante.
*   Probado en Chromium con Supabase simulado (PAS sin comisión: cero menciones; con comisión cobrada: aparece).




### 2026-10-01 — Contactos: el mail se registra antes de abrirse y chip "Para descartar"
*   **Mail de presentación** (`PASCard.mandarMail`, `TabContactos`, `App.handleMailEnviado`): primero se guarda el contacto y recién después se abre Gmail (la pestaña se abre en el click y se cierra si falla) o el correo del celular. Si no se pudo guardar, aviso en la lista, el PAS queda y no se abre el mail. Si se guardó, el PAS aparece al instante en Contactados ("mail enviado"). `insertHistorialEntry` devuelve si se guardó.
*   Dato del 01/10: los mails sí quedaban registrados (consulta en `pas_historial`: 31 el 29/09, 9 el 30/09). Que un PAS "vuelva" al día siguiente tiene otra causa, en revisión (posible: el mismo mail en varios contactos del Excel).
*   **Contactados → "Para descartar"**: contactados hace más de 60 días que no derivaron, no están descartados ni quedaron como interesados. Botón "Descartar los N" (confirma y deja "Deshacer") y de a uno como siempre. `App.handleDescartarVarios(ids, valor)`.
*   Probado en Chromium con Supabase simulado (falla y éxito del registro, descarte en bloque y deshacer).


### 2026-10-01 — Números → Análisis con los números del estudio y objetivos; Compañías prioriza las que tienen casos
*   **Análisis → Resumen**: arriba, los números que salieron de Hoy: Cobrado en el año (contra el anterior), Este mes (contra el anterior), Por cobrar (casos con honorarios cargados) e Histórico cobrado (casos totales y en gestión). Sigue "Comisiones pagadas a PAS" (los PAS que ya tienen comisión la mantienen; solo no se ofrece a PAS nuevos). Debajo, **Objetivos** del período en curso con su avance (`analisis/ObjetivosResumen.jsx`, reusa `TarjetaObjetivo`; se editan en Ajustes). `App.jsx` pasa `historial` a `TabAnalisis`.
*   **Compañías**: abre en "Con casos en curso"; "Ficha incompleta" cuenta solo las que tienen casos en curso (antes marcaba las 112); buscando aparecen todas.
*   Probado en Chromium con Supabase simulado.


### 2026-10-01 — Diagnóstico: Casos PAS, Clientes y gastos fijos
*   **Casos PAS** (`TabCasos.jsx`): los 13 chips pasan a filtros que se combinan: Activos / Todos, **Etapa** en un selector, **Datos faltantes** (en curso sin DNI, sin teléfono o sin monto reclamado; $1 cuenta como faltante) y una segunda fila "A quién le toca" (Vos · Cliente · Compañía · Mediación / juicio; tocar de nuevo lo apaga). Con "Datos faltantes" cada fila dice qué falta y tocarla abre la ficha en Datos (o en Montos si solo falta el monto). Sale el chip "Sin DNI" (queda dentro de Datos faltantes).
*   Decisiones del usuario (01/10): Mosca Doulay (AF948EU) es un reclamo a **dos compañías**, no un duplicado. Usa **Tabla**; el tablero le resulta incómodo (queda, sin cambios). El caso de prueba EKF078 va a la papelera (lo hace el usuario desde la app).
*   **Clientes** (`TabClientes.jsx`): "Sin Pas" deja de figurar como PAS y se muestra arriba como **Casos directos** (sin comisión, portal ni resumen del mes). Chips Con casos (por defecto) / Sin casos / Todos; buscando aparecen todos.
*   **Ritmo de derivación** (`estadisticasPas.js`): cuenta días distintos (varios casos el mismo día = una derivación; se acabó "cada 0 d") y la fecha de llegada es la derivación, o el inicio del reclamo, o el alta (`fechaLlegada`). Un PAS con casos sin ninguna fecha dice "sin fecha de derivación" en vez de "sin casos".
*   **Finanzas → Gastos**: atajos "+ Matrícula" y "+ Suscripción a Claude" que abren el gasto ya armado como "se repite todos los meses"; solo falta el monto. Desaparecen cuando ya están cargados.
*   **Expedientes**: no hay listado. En el Drive (carpeta "Causas") hay 18 carpetas que sirven de borrador; ver "Expedientes para cargar" en Pendientes.
*   Probado en Chromium con Supabase simulado (filtros combinados, abrir en Datos/Montos, casos directos, ritmo, atajo de gasto fijo, 375 px).


### 2026-10-01 — Ficha del caso: ofertas en un solo lugar, Montos según la etapa, sin checklist
*   **Ofertas**: se cargan solo en Montos → "Ofertas de la compañía" (se sacó "Último ofrecimiento"). Cargar una pasa el caso a Con ofrecimiento si estaba antes; pasar a Esperando pago (ficha, fila o tablero) deja **aceptada** la última sin responder y, si no hay monto acordado, lo completa con esa oferta (`aceptarUltimaPendiente` devuelve la oferta).
*   **Fila rápida de Casos PAS**: "Ofrecido" ya no se autoguarda con cada tecla; al salir del campo (o Enter) con otro monto **carga una oferta nueva** (la anterior queda en el historial, nota en la bitácora y pase a Con ofrecimiento). No corrige la última: eso se hace en la ficha.
*   **Montos** ordenado por etapa con bloques plegables. **Sin checklist de documentación** (borrado `caso/ChecklistDocumental.jsx`; la columna `documentacion` queda en la base).
*   Probado en Chromium con Supabase simulado: oferta desde la ficha (pasa a Con ofrecimiento, mensaje con el monto), Esperando pago desde la ficha y la fila (oferta aceptada + monto acordado), fila con pausa a mitad de escritura (no crea ofertas intermedias), 375 px sin desborde. El tablero usa el mismo código, sin prueba propia.


### 2026-10-01 — Menú de 8 pestañas + Ajustes, Números y Mi día compacto
*   **Menú**: Hoy, Casos PAS, Expedientes, Contactos, Clientes, Compañías, **Números**, Herramientas; abajo **Ajustes** y Apariencia y backup.
*   **Números** = Finanzas + Análisis (las claves internas siguen siendo `finanzas` y `analisis`; `EncabezadoNumeros.jsx` pone el título y el selector).
*   **Ajustes** (`TabAjustes.jsx`, clave `ajustes`): Rutina (editar), Objetivos, Mis datos, Modelos de escritos, Calendario en el celular. Se borraron la pestaña Rutina (`TabRutina.jsx`) y las "Listas de hoy" (`rutina/ListasAutomaticas.jsx`); de `ChecklistRutina.jsx` quedan `FilaItem` y `BotonAcceso`. Herramientas queda con 5.
*   **Mi día** (Hoy): una lista con lo que falta de la rutina en orden de horario (lo tildado queda tachado unos segundos; "Ver hechos" lo muestra), el bloque de ahora marcado, después lo semanal/mensual y el objetivo del año.
*   **Análisis → Resumen**: en lugar de la lista de cobros (está en Hoy), "Cobros pendientes por compañía" (`analisis/CobrosPorCompania.jsx`: debe, tus honorarios, vencido, atraso promedio, próximo pago). Borrado `dashboard/CobrosPendientesCard.jsx`.
*   **Condiciones de cada compañía**: se editan solo en su ficha. En Análisis → Compañías se muestran (con "≈" lo que surge de los casos) y el nombre abre la ficha; ahí solo queda editable el margen general de reclamo quieto. Análisis se recarga cuando cambia una ficha.
*   `cobrosPendientes.diasRestantes` cuenta días de Argentina (`diasHasta`).


### 2026-10-01 — Qué ve el PAS de la bitácora (SQL 43)
*   **SQL 43** (`sql/2026-10-01_43_bitacora_visible_pas.sql`, correr a mano **antes** del deploy): `acciones.visible_pas` (por defecto interno) + clasificación de lo cargado (visibles: cambios de etapa y lo manual; internos: "Hecho: …", reiteraciones, ofertas, agenda, escritos/PDF, carpetas, archivos renombrados, expedientes) + política `pas_ve_movimientos` que solo deja leer los visibles.
*   Código: `registrarAccion(casoId, texto, { visiblePas })` (interno por defecto); los cambios de etapa (ficha, fila de Casos, tablero) y lo cargado a mano van visibles. En la Bitácora, "Lo ve el PAS" en el editor y la marca "Interno · no lo ve el PAS"; en Resumen, "· interno". El portal filtra `visible_pas` (así el administrador ve lo mismo que el PAS).


### 2026-10-01 — Hora de Argentina en toda la app y bitácora editable desde Resumen
*   **Hora de Argentina siempre** (`America/Argentina/Buenos_Aires`, aunque el dispositivo esté en otra zona): `formatters.js` → `ZONA_AR`, `partesAR`, `instanteAR`, `diasEntreFechas`; `fechaLocalISO()` = hoy en Argentina; `sumarDias`, `diasHasta`, `diasDesde`, `fechaEnDias` cuentan días de calendario sin horas. `main.jsx` hace que todo `toLocaleDateString/TimeString/String` use esa zona y 24 h. Agenda (`armarInicio`, `fechaDe`, `horaDe`, Google Calendar), rutina (`minutosAhora`), Cambios de datos y los `toISOString().slice(0, 10)` (fecha de derivación del portal, alta de caso, backups, índices) pasaron a hora de Argentina.
*   **Bitácora**: los movimientos automáticos se guardan con hora UTC y se mostraban cortando la fecha: lo hecho después de las 21 h figuraba al día siguiente (también en el portal del PAS y en la vista del cliente). `diaDeAccion(fecha)` da el día de Argentina (las fechas elegidas a mano, 00:00 UTC, se toman tal cual).
*   Editar un movimiento: tocar el texto en Bitácora o en "Últimos movimientos" de Resumen abre "Editar acción" (texto y fecha). Si no se cambia la fecha, se conserva la hora guardada. En casos PAS avisa que el PAS lo ve en su portal.
*   Para hacer: alto fijo (unas 3 tarjetas) con scroll, como Cobros pendientes.


### 2026-10-01 — Hoy ordenado
*   **Para hacer**: una tarjeta por caso (o expediente) con todos sus pendientes; arriba lo vencido y lo de hoy, plegado lo de los próximos días y sin plazo. Acciones rápidas sin abrir la ficha: **Hecho** (la acción va a la bitácora como "Hecho: …" y se carga la próxima con plazo Mañana/3/7/14 d o fecha), **Posponer** y **Reiteré hoy** (`storage.completarAccion`, `posponerAccion`).
*   **Mi día** (reemplaza "Ahora toca" y "Prospección del día"): toda la rutina del día por bloques, semanales/mensuales pendientes y objetivo del año. Se tildan solos (por el título del ítem, `utils/medidasRutina.js`): WhatsApp y mails a PAS (barra con la meta del título), reclamos quietos, pedir respuesta a iniciados, próximas acciones al día.
*   Sin KPIs en Hoy. "Ver detalle en Análisis" de Cobros va a Análisis (iba a Finanzas). En Cobros, "Falta: …" solo si falta una de las dos cosas.
*   Lógica: "A la firma" solo en Con ofrecimiento; al pasar a Esperando pago se completa `fecha_firma` si está vacía. "Honorarios facturados sin cobrar" solo cuando la indemnización ya se pagó (vence 30 d después de la factura o del pago).
*   Arreglo: `useRutina.hecho` recibía la posición de la lista como fecha en `filter(hecho)` y los contadores de la rutina daban 0.


### 2026-10-01 — Honorarios % y plazo de pago por compañía (SQL 42)
*   `sql/2026-10-01_42_condiciones_companias.sql` (correr a mano): % de honorarios (honorarios / indemnización) de 14 compañías y plazo de pago (mediana firma o aceptación → pago, casos cobrados) de 10, calculados con los casos. Quedan para cargar a mano el % de Mercantil Andina y San Cristóbal (casos al 10 y al 15) y el plazo de Paraná (un solo caso, 116 días).


### 2026-10-01 — Directorio de compañías desde la SSN (SQL 41 y 41b)
*   `sql/2026-10-01_41_companias_ssn.sql` + `41b` (correr a mano, en orden 39 → 40 → 41 → 41b): razón social y CUIT de las 26 compañías con casos y 86 nuevas, del listado `Aseguradoras_SSN.xlsx` (SSN, Datos Abiertos a 12/2025). Solo Seguros Generales, Transporte Público y "Todas". No pisa razón social ni CUIT cargados. La razón social queda como en la SSN. Domicilios, mails y teléfonos: pendientes (la SSN pide reCAPTCHA por compañía).
*   Nombres cortos de las nuevas: los de `COMPANIAS_CONOCIDAS` cuando coinciden; "(Transporte)" para mutuales de transporte público homónimas; "Galicia Seguros" = SEGUROS GALICIA S.A. (30-50000012-7, la de las facturas) y "Galicia Seguros SAU" la otra.


### 2026-10-01 — Compañías: CUIT, fichas que faltaban y notas (SQL 40)
*   **SQL 40** (`sql/2026-10-01_40_companias_cuit.sql`, correr a mano; requiere el 39): crea la ficha de cada compañía que aparece en los casos (26), carga el CUIT de 17 (sacados de las facturas de ARCA, dígito verificador controlado; no pisa uno cargado) y borra `legal_domicilio`, `legal_cp`, `legal_localidad`, `legal_provincia` (sin uso).
*   **Ficha de la compañía**: nueva sección **Notas** (`pas_companias.notas`, texto largo que se guarda al salir del campo): cómo se reclama, qué documentación piden, a quién llamar.
*   Facturas de honorarios 0009 a 0062 cargadas en cada caso (`nro_factura` en formato ARCA `0001-000000NN`) con `sql/datos_2026-10-01_carga_facturas.sql` (datos, no se versiona).


### 2026-10-01 — Arreglo de errores (compañías, pantalla en blanco, ficha del caso)
*   **SQL 39** (`sql/2026-10-01_39_auditoria_sin_id.sql`, **correr a mano**; la primera versión terminaba con una prueba `begin … rollback` que en el SQL Editor deshacía también el arreglo: corregida el mismo día, control `arreglo_activo = true`): el trigger de auditoría del SQL 31 sacaba `fila_id` de la columna `id`, que `pas_companias` no tiene → **todo guardado de una compañía fallaba** ("null value in column fila_id"). Ahora usa `id`, o `compania`, o `pas_id`. Verificado en vivo antes del arreglo.
*   **Pantalla en blanco**: `vite.config.js` pasa de `base: './'` a `base: '/'` (con `./assets/…`, entrar a `/portal/` con barra final pedía `/portal/assets/…` y Vercel devolvía el HTML). `vercel.json` ya no reescribe `/assets/*` a `index.html` (un archivo de una versión vieja da 404 real). Nuevo `ui/AtrapaErrores.jsx`: envuelve toda la app y cada pestaña (se limpia al cambiar de pestaña); si falta un archivo de una versión anterior (deploy con la app abierta) recarga sola una vez por minuto; si no, muestra "Algo falló" con Reintentar / Recargar.
*   **Ficha del caso**: el realtime se re-suscribía en cada render (`hooks/useRealtimeSync.js` ahora guarda el callback en una ref y pasa el evento). El eco del propio guardado pisaba lo que se estaba escribiendo y, como el autoguardado comparaba contra cómo se abrió la ficha, se re-guardaba cada 2,5 s mientras estaba abierta. Ahora compara contra lo último guardado (`guardadoRef`) y el realtime solo actualiza el formulario si no hay cambios sin guardar.
*   **Portal PAS**: borrar un caso agregaba una tarjeta vacía en la lista del productor (el realtime del DELETE). Ahora la saca.


### 2026-09-29 — Cierre de la semana del plan de funciones
*   Publicado en `main` todo el plan: fases 0 (links `?abrir=` y Mis datos), 1 (auditoría), 2 (escritos con modelos, PDF y Word), 3 (plazos del catálogo y aviso de fatales), 4 (calendario en el celular), 5 (novedades y vista del cliente de expedientes), 6 (neto por caso, gastos a recuperar, liquidaciones) y 7a (bandeja PJN/MEV manual). **7b descartada.**
*   Control de SQL 34, 35 y 36 (en el SQL Editor; tiene que dar todo `true`):
    `select to_regclass('public.calendario_tokens') is not null as sql34, exists(select 1 from information_schema.columns where table_name='acciones' and column_name='visible_cliente') as sql35, to_regclass('public.liquidaciones') is not null and to_regclass('public.resultado_casos') is not null as sql36;`
*   Funciones partidas en archivos de menos de 100 líneas (el panel cortaba en la 100): `notificar/{index,base,avisos,resumen}.ts`, `calendario/{index,ical}.ts`. Verificado: empaquetadas con esbuild dan el mismo código que antes.
*   Deploy de funciones: `notificar` (redesplegar con el código de `supabase/functions/notificar/index.ts`) y `calendario` (nueva, sin verificación de JWT). Paso a paso en la conversación del 29/09: panel de Supabase → Edge Functions → editar/pegar el código → Deploy; o CLI `supabase functions deploy notificar` y `supabase functions deploy calendario --no-verify-jwt`.


### 2026-09-29 — Fase 7a del plan de funciones: bandeja de novedades judiciales (SQL 37, corrido)
*   **SQL 37** (`sql/2026-09-29_37_novedades_judiciales.sql`): `expedientes.portal` (pjn | mev | otro), `url_portal`, `numero_normalizado` (generado); tabla `novedades_judiciales` con `hash` único (trigger) para no cargar dos veces lo mismo. Sin scraping ni claves guardadas: todo se pega a mano.
*   **Expedientes → chip "Novedades (N)"** (o "Pegar novedad" si no hay): `expediente/BandejaNovedades.jsx`. "Pegar novedad" (texto, expediente, fecha, tipo, link); si el texto trae el número de un solo expediente se asigna solo (`expedienteDelTexto`, ignora fechas). Cada novedad: **Integrar** (nota editable en la Bitácora — `acciones` con el id del expediente en `caso_id` — y, opcional, un plazo del catálogo contado desde la fecha de notificación, con el vencimiento en vivo) o **Descartar**. Sin expediente: "Asignar a".
*   **Ficha del expediente**: en Datos, "Portal donde se consulta" y "Link directo"; arriba, **"Abrir en PJN/MEV"** (el link directo o la consulta general). También en el click derecho del expediente. `novedades_judiciales` entra en la copia de seguridad.
*   Probado en Chromium con Supabase simulado: detección del número, aviso de duplicada, asignar, descartar, integrar con plazo (traslado 15 días hábiles desde 01/10 → vence 23/10 saltando el 12/10), nota en la Bitácora, link del portal en la ficha, 400 px sin desborde.


### 2026-09-29 — Fase 6 del plan de funciones: neto por caso, gastos a recuperar y liquidaciones en los escritos (⚠️ requiere SQL 36)
*   **SQL 36** (`sql/2026-09-29_36_finanzas_caso.sql`): `gastos.recuperable` / `recuperar_de` (cliente | compania | costas) / `recuperado_en`; vista `resultado_casos` (honorarios, comisión, gastos, por recuperar, neto, días hasta el cobro); tabla `liquidaciones` (resultado de la calculadora de intereses guardado en un caso o expediente).
*   **Ficha del caso → Montos y honorarios → "Resultado del caso"** (`caso/ResultadoCaso.jsx`): + honorarios − comisión − cada gasto del caso = **neto**; "+ Gasto" (categoría, monto, detalle, "Se recupera" y de quién); "Marcar recuperado" / "Deshacer recuperado"; "Por recuperar" y días desde la derivación hasta el cobro.
*   **Finanzas → Gastos**: "Se recupera (lo paga otro después)", de quién y "Recuperado el"; etiqueta en la lista. **Finanzas → Rentabilidad** (nueva, `finanzas/Rentabilidad.jsx`): por compañía o por PAS, casos con honorarios cobrados: honorarios, comisiones, gastos, **neto**, neto por caso, días a cobro y neto por mes de trámite (para comparar la que paga rápido con la que paga más pero tarde); y la lista de **gastos por recuperar** (abre el caso en Montos). Se hizo en Finanzas y no en Análisis porque ahí ya se cargan los gastos.
*   **Herramientas → Intereses y actualización → "Guardar en un caso o expediente"**: elegís el método y el caso/expediente; queda en `liquidaciones`. **Generar escrito**: si el modelo usa `{{liquidacion}}`, elegís cuál de las guardadas (la más nueva por defecto); si no hay, explica cómo guardarla. `utils/finanzas.js`: `cargarGastosDe`, `resultadoDeCaso`, `hayRecuperables`, `RECUPERAR_DE`, `cargarLiquidaciones`, `guardarLiquidacion`. `liquidaciones` entra en la copia de seguridad semanal.
*   Probado: SQL en Postgres 16 (dos veces; neto 210.000 con 50.000 por recuperar y 260.000 una vez recuperado); la app en Chromium con Supabase simulado: neto del caso 220.000 → 270.000 al marcar recuperado, gasto nuevo recuperable del cliente, liquidación guardada desde la calculadora y usada en "Nota al cliente con la liquidación", Rentabilidad por compañía y por PAS con el gasto por recuperar, modal de gasto con "Se recupera", 400 px sin desborde. **Falta:** correr el SQL 36. Sin él, el neto se ve igual (con los gastos que ya tengas) pero sin la parte de recuperables ni las liquidaciones. Quedó afuera la actualización automática mensual de IPC/ICL (sigue con el botón).


### 2026-09-29 — Fase 5 del plan de funciones: novedades para el cliente y vista del cliente de expedientes (⚠️ requiere SQL 35) — etapa 7 del plan ATG Lex
*   **SQL 35** (`sql/2026-09-29_35_portal_movimientos.sql`): `acciones.visible_cliente` + `texto_cliente`; `movimientos_cliente(patente, dni, caso_id)` (novedades del caso para la vista del cliente) y `consultar_expediente_cliente(dni, codigo)` (estado, mensaje, novedades y próximas audiencias; solo expedientes visibles; el código se compara sin guiones; 5 intentos fallidos cada 15 min con la tabla `pas_cliente_intentos`, clave `EXP:<código>`). **No toca** la política `pas_ve_movimientos` del SQL 06: el PAS sigue viendo toda la bitácora de sus casos (el borrador la reemplazaba y le ocultaba lo interno; se descartó).
*   **Bitácora** (casos y expedientes, `caso/SeccionTimeline.jsx` prop `cliente`): botón **"Mostrar al cliente"** en cada movimiento y casilla "Lo ve el cliente" al crear/editar, con "Cómo lo lee el cliente" (opcional; si queda vacío ve la descripción). Etiqueta verde "Lo ve el cliente: “…”". Al guardar ofrece **"Avisarle por WhatsApp"** con el texto y el link a su vista. Sin el SQL 35 no aparece nada (`utils/novedadesCliente.js → hayNovedadesCliente`).
*   **Vista del cliente de casos** (`portal/PortalCliente.jsx`): sección **"Novedades de tu reclamo"** (las últimas 5, "Ver las N").
*   **Vista del cliente de expedientes** (`portal/PortalExpediente.jsx`, `/?vista=expediente&codigo=ABCD-12`): DNI + código (precargado desde el link) → carátula, juzgado y número, estado en palabras simples, próximas audiencias, mensaje del estudio, novedades y WhatsApp. Se instala con el manifiesto de la vista del cliente; título "Mi expediente". En la ficha del expediente (interruptor "Visible para el cliente"): **"Copiar link y código"**.
*   Probado: SQL en Postgres 16 (dos veces; el cliente ve solo lo marcado con su texto, DNI malo no ve nada, código con o sin guion, el PAS sigue viendo 2 de 2 movimientos); la app en Chromium con Supabase simulado: mostrar al cliente (guarda visible + texto), link de WhatsApp, etiqueta, la novedad en la vista del cliente (y no la interna), copiar link del expediente, vista del expediente (código precargado, DNI malo, datos completos, freno de intentos), 400 px sin desborde, sin SQL 35 todo como antes. **Falta:** correr el SQL 35 y probarlo con un cliente real.


### 2026-09-29 — Fase 4 del plan de funciones: calendario en el celular (⚠️ requiere SQL 34 + desplegar la función `calendario` sin JWT)
*   **SQL 34** (`sql/2026-09-29_34_calendario.sql`): `calendario_tokens` (token secreto de 64 caracteres, qué incluir, `ultimo_uso`) + `nuevo_token_calendario(incluir)` (solo administrador; apaga el link anterior).
*   **Función `calendario`** (`supabase/functions/calendario/index.ts`, nueva): `GET /functions/v1/calendario?t=<token>` devuelve un iCalendar con mediaciones/audiencias/reuniones (con hora, link y lugar o juzgado), plazos pendientes (todo el día, "VENCE (fatal): …", alarma la tarde anterior), escritos pendientes y, si se elige, las próximas acciones. Cada evento trae el link que abre la ficha (`?abrir=`). Renglones plegados a 75 bytes sin cortar tildes; token inválido → 404. **Se despliega sin verificación de JWT** (Google lo pide sin credenciales): `supabase functions deploy calendario --no-verify-jwt` o, en el panel, "Enforce JWT verification" apagado.
*   **Herramientas → Calendario en el celular** (`herramientas/CalendarioCelular.jsx`, `utils/calendario.js`): elegir qué incluir, "Crear mi link", **"Agregar a Google Calendar"** (abre Google con el calendario listo para agregar), copiar, **"Probar"** (cuenta los eventos o dice si falta desplegar la función / si pide JWT), "Regenerar link", y cuándo lo leyó Google por última vez. Google relee cada 8–24 h y es de una sola vía; lo urgente sigue llegando por push.
*   Probado: SQL en Postgres 16 (dos veces; solo el administrador crea links, un visitante no ve nada, regenerar deja uno activo); la función en Node con datos simulados (5 eventos, validado con el lector ical.js, token inválido 404); la pantalla en Chromium con Supabase simulado, compu y celular: crear el link con lo elegido, "Probar" (cuenta 2 eventos), "Agregar a Google Calendar" abre `calendar.google.com/calendar/r?cid=webcal://…`, copiar, cambiar qué incluir guarda, regenerar apaga el anterior, avisos si la función pide JWT o no está desplegada, sin desborde en 400 px. **Falta:** correr el SQL 34, desplegar la función y suscribirlo en Google.


### 2026-09-29 — Fase 3 del plan de funciones: plazos condicionados y aviso de plazos (⚠️ requiere SQL 33 + redesplegar `notificar`)
*   **SQL 33** (`sql/2026-09-29_33_plazos_condicionados.sql`): catálogo `tipos_plazo` con **23 actuaciones** (CPCCN, CPCCBA, laboral CABA y Ley 17.418 para casos PAS), todas con **"Revisar norma"** (`verificado = false`) hasta que las confirmes; `plazos` + `tipo_plazo_id`, `avisar_dias_antes`, `avisado_en`, `jurisdiccion`; vista `plazos_para_avisar`.
*   **Nuevo plazo → "¿Qué pasó?"** (`expediente/ListaPendientes.jsx`): buscás la actuación (filtrada por jurisdicción y fuero del expediente), se completan qué hay que hacer, días, cómputo y clase; ponés la fecha de notificación y ves el vencimiento con los feriados salteados. Se puede seguir cargando a mano. Campo "Avisarme (días antes)". Al marcar **Cumplido** un plazo con siguiente (apelar → expresar agravios) ofrece **"Cargarlo"**.
*   **Casos PAS:** en la ficha → Datos, sección **Plazos** (`caso/PlazosCaso.jsx`, mismo componente): plazos de la compañía (art. 56 y 49 Ley 17.418, intimaciones). Salen en Hoy como los de expedientes.
*   **Herramientas → Calculadora de plazos → "Catálogo de actuaciones"** (`herramientas/CatalogoPlazos.jsx`): filtros (CABA, PBA, Federal, Casos PAS, A revisar), tildar **Verificado**, editar días/norma/jurisdicción/fuero/siguiente, crear, desactivar y eliminar los propios. `utils/tiposPlazo.js` (datos y búsqueda).
*   **Aviso al celular** (`supabase/functions/notificar`): en el cron de las 9, cada **plazo fatal** dentro de sus días de aviso manda su propia notificación ("Vence mañana: Contestar la demanda · PEREZ c/ LOPEZ") que abre la ficha (`?abrir=`), una vez por día; el **resumen del día** suma plazos vencidos, de hoy y próximos. De paso: los eventos de agenda de expedientes salen con la carátula y abren la ficha. **Hay que redesplegar la función:** `supabase functions deploy notificar`.
*   Probado: SQL en Postgres 16 (dos veces, con la auditoría del SQL 31); la función `notificar` en Node con base simulada (2 avisos fatales con link, resumen con 1 vencido / 1 hoy / 2 próximos, no repite en el mismo día, sin SQL 33 sigue andando); la app en Chromium con Supabase simulado: sugerencias por jurisdicción, vencimiento 01/10 + 15 hábiles = 23/10 salteando el 12/10, guardado con tipo y aviso, cadena apelar → agravios, plazos del caso, catálogo (verificar, crear), celular sin desborde, sin SQL 33 queda como antes. **Falta:** correr el SQL 33, redesplegar `notificar` y ver llegar un aviso real.


### 2026-09-29 — Fase 2 del plan de funciones: escritos con modelos (⚠️ requiere SQL 32)
*   **SQL 32, en tres archivos que se corren en orden** (`sql/2026-09-29_32_modelos_escrito.sql` = tablas, `…_32b_modelos_base.sql` = modelos 1 a 5, `…_32c_modelos_base.sql` = modelos 6 a 9 y control final). Se dividió porque al SQL Editor llegaron solo las primeras 100 líneas del archivo original (197) y dio "unterminated dollar-quoted string"; con un error así no se ejecuta nada. `modelos_escrito` (título, categoría, para casos/expedientes/ambos, cuerpo, firma, pie con logo, activo) con **9 modelos base** (reclamo extrajudicial, pedido de respuesta, reiteración, aceptación de ofrecimiento, reconsideración, intimación de pago, nota al cliente de mediación, nota al cliente con la liquidación, escrito judicial) + `escritos_generados` (historial) + `pas_ajustes['estudio']` (si ya guardaste Mis datos, no los pisa). Re-ejecutable: no pisa los modelos editados.
*   **"Generar escrito"** (`escritos/ModalEscritos.jsx`, abierto con `abrirEscritos()` de `utils/escritoAbierto.js` y mostrado por `EscritosHost` en `App.jsx`): desde la ficha del caso, la del expediente (botón nuevo) y el click derecho de casos y expedientes. Elegís el modelo → contestás sus preguntas (montos con letras) y la documental del reclamo → vista previa con lo que falta resaltado, o "Editar texto" a mano → **PDF**, **Word** (.docx, editable) o **Copiar texto**. Con la carpeta del caso vinculada guarda ahí (pregunta si reemplaza); si no, abre el explorador. Si falta el DNI se completa en el momento y queda guardado en el caso. Cada escrito queda en la Bitácora ("Escrito: … (PDF)") y en `escritos_generados`. Sin el SQL 32 avisa y ofrece "Usar el reclamo de siempre".
*   **Herramientas → Modelos de escritos** (`herramientas/Modelos.jsx`): editar, duplicar, desactivar, crear y eliminar (los base no se eliminan); insertar variables y atajos donde está el cursor; vista previa con cualquier caso.
*   Motor: `utils/plantillas.js` (variables del caso, compañía, expediente y estudio; `{{? pregunta | etiqueta | tipo}}`; `{{#si campo}}…{{/si}}` que saca el renglón si queda vacío; números a letras; **cada Enter es un renglón y una línea en blanco separa párrafos**). Salidas: `utils/escritoPDF.js` (jsPDF: justificado con negrita en el medio, títulos, ítems, firmas cliente / estudio / ambos, pie con logo) y `utils/escritoDocx.js` (librería `docx`, dependencia nueva, se baja solo al pedir Word). `utils/modelos.js` (datos), `pdfEditor.elegirDestino` acepta también .docx. Las 5 cartas a la compañía traen fecha y destinatario. Pruebas del motor: `node docs/plan-funciones/codigo/plantillas.test.mjs`.
*   El **portal PAS** sigue con el reclamo de siempre (`generarEscrito.js`); los modelos son solo del administrador. `modelos_escrito` y `escritos_generados` entran en la copia de seguridad semanal.
*   Probado: el SQL en Postgres 16 (dos veces); el motor con pruebas; PDF (reclamo y aceptación mirados como imagen) y Word generados en Node; la app en Chromium con Supabase simulado, compu y celular: modelos por ámbito, monto en letras, DNI completado y guardado en el caso, PDF y Word por el explorador, copiar, edición manual, historial y bitácora, click derecho, expediente, editor de modelos (editar, crear con variables), sin SQL. **Falta:** correr el SQL 32, guardar en una carpeta real vinculada y abrir un .docx en Word.


### 2026-09-29 — Fase 1 del plan de funciones: auditoría de cambios (⚠️ requiere SQL 31)
*   **SQL 31** (`sql/2026-09-29_31_auditoria.sql`): tabla `auditoria` + trigger `auditar()` en `pas_casos`, `expedientes`, `plazos`, `pas_eventos`, `gastos`, `pas_ofertas` y `pas_companias`. Cada alta, cambio o borrado queda registrado con **solo los campos que cambiaron** (`{campo: [antes, después]}`), quién (`admin` / `pas` / `cliente` / `sistema`) y cuándo. Un guardado sin cambios reales (el autoguardado reenvía el caso entero) no deja nada. Ignora `created_at`, `updated_at`, `revisado_en` y `mensaje_cliente_fecha`. Solo lectura para el administrador (nadie puede editar ni borrar desde la app). Limpieza automática semanal de lo que tenga más de 18 meses (pg_cron). Función `historial_de(tabla, id)`.
*   **Bitácora → "Cambios de datos"** (segmentado Movimientos / Cambios de datos, en la ficha del caso y del expediente): fecha y hora, quién (Vos / PAS / Cliente / Automático), "Último ofrecimiento: ~~$ 1.200.000~~ → $ 1.500.000", el checklist como "tildó DNI", altas y bajas. **"Volver a este valor"** cambia el campo en la ficha y lo guarda el autoguardado (así la vuelta atrás también queda registrada y no la pisa el autoguardado). No aparece para `estado_honorarios` y `monto_honorarios`, que los calcula el guardado. Sin el SQL 31 avisa "Falta correr el SQL 31".
*   Archivos: `utils/auditoria.js` (lectura, etiquetas legibles de cada campo, formato de valores), `caso/CambiosDatos.jsx`, `caso/SeccionTimeline.jsx` (prop `cambios`), `CasoUnificado.jsx` y `expediente/FichaExpediente.jsx` (recargan la lista después de cada guardado). `schema.sql` actualizado.
*   Probado: el SQL en Postgres 16 local junto con la papelera real (SQL 26): el PAS deriva (rol pas), el autoguardado con cambios deja un registro y sin cambios ninguno, eliminar y recuperar quedan como baja y alta, el administrador lee, un PAS y un visitante no ven nada, borrar/editar/insertar a mano no se puede; se puede volver a correr. La pantalla en Chromium con Supabase simulado (compu y celular): lista, "Volver a este valor" en un caso (sale el guardado con la fecha anterior) y en un expediente, y el aviso sin SQL. **Falta:** correr el SQL 31 en Supabase y verlo con datos reales.
*   No entra en la copia de seguridad semanal (puede crecer mucho y no hace falta para restaurar).


### 2026-09-29 — Fase 0 del plan de funciones: links a una ficha y "Mis datos"
*   **Links que abren una ficha:** `/?abrir=caso-<id>` y `/?abrir=expediente-<id>` (`utils/enlaces.js`: `linkFicha`, `leerAbrir`, `limpiarAbrir`). `App.jsx` lo resuelve apenas cargan los casos (después de cuenta + PIN) y saca el parámetro de la barra; si el caso no existe avisa "puede estar en la papelera". `?caso=` sigue siendo la vista del cliente. Click derecho en casos y expedientes: **"Copiar link de la ficha"**. Lo van a usar el calendario (fase 4) y los avisos push (fase 3).
*   **Notificaciones con la app abierta** (`public/sw.js`): antes solo enfocaban la app; ahora, si el aviso trae `?abrir=`, le mandan el link por mensaje y se abre la ficha.
*   **Herramientas → Mis datos** (`herramientas/MisDatos.jsx`, `utils/estudio.js`): nombre, matrículas, condición fiscal, CUIT, domicilio constituido, mail y teléfono en `pas_ajustes` (clave `estudio`, requiere SQL 27). `generarEscrito.js` ya no los tiene fijos: usa `cargarEstudio()` (lo guardado sobre `ESTUDIO_BASE`); el portal PAS no puede leer `pas_ajustes` y sigue con los de base. Mientras no guardes nada, el reclamo sale igual que antes (mismo texto).
*   Probado en Chromium con la app compilada y Supabase simulado: link a caso, a expediente, a caso inexistente, `?caso=` intacto, mensaje del service worker con la app abierta, ítem del menú, Mis datos (carga la base y guarda). **Falta probar en uso real:** tocar una notificación real y guardar Mis datos contra la base.


### 2026-09-29 — Plan de funciones nuevas (análisis de las 10 funciones de Lex-Doctor / IUSNET / LegalSurf; PROPUESTO)
*   `docs/plan-funciones/`: `ANALISIS.md` (qué hay, utilidad, complejidad, prioridad y balance de cada función), `PLAN.md` (fases 0–7 con esquemas, archivos y criterios de "listo"), `presentacion.html` (cómo se vería cada pantalla; publicada como artifact privado: https://claude.ai/artifact/PerhWd53EsETAqEfcWDNec), borradores SQL 31–38 en `sql/`, motor de plantillas `codigo/plantillas.js` (+ pruebas) y la Edge Function del calendario `funciones/calendario.ts`.
*   **Orden propuesto:** 0) preparación (links `?abrir=caso-ID`, datos del estudio) → 1) auditoría (SQL 31) → 2) escritos con modelos (SQL 32) → 3) plazos condicionados + aviso de plazos en el push (SQL 33) → 4) calendario suscribible .ics (SQL 34) → 5) movimientos visibles + vista del cliente de expedientes = etapa 7 (SQL 35) → 6) resultado por caso y liquidaciones (SQL 36) → 7) opcionales: bandeja PJN/MEV manual (SQL 37) y búsqueda en documentos (SQL 38).
*   **Descartado:** scraping de PJN/MEV, sincronización bidireccional con la API de Google Calendar, OCR por ahora, registro de horas.
*   Los SQL 31–38 se probaron en Postgres 16 local con el esquema real (dos corridas cada uno); **no se corrió nada en la base real ni se tocó el código de la app.**
*   Hallazgos: el resumen diario (`notificar`) no incluye la tabla `plazos` (un plazo fatal de expediente no llega por push); `?caso=` en la URL ya lo usa la vista del cliente (los links directos a una ficha necesitan otro parámetro).


### 2026-09-29 — Compañías: directorio único que alimenta al resto (⚠️ requiere SQL 30)
*   Pestaña **Compañías** en el menú: lista las compañías con ficha y las que aparecen en casos, con casos en curso/total, contactos y qué le falta a la ficha. Filtros: todas, con casos en curso, ficha incompleta. Click derecho: copiar razón social / CUIT, mails.
*   Ficha (`companias/FichaCompania.jsx`, se abre de cualquier lado con `abrirCompania`; se puede eliminar si no tiene casos): razón social, CUIT (valida dígito verificador), domicilio (uno solo: legal y para notificar), mail y teléfono general, contactos (siniestros, estudio gestor, analista, mediación, facturación), honorarios %, plazo de pago, margen para reiterar, y los casos de la compañía.
*   Alimenta: **Carta documento** (destinatario = razón social + domicilio; solo guarda domicilio si la ficha no tenía), **escritos** (encabezado con razón social, CUIT y domicilio), **ficha del caso** (contactos de la compañía con mail/teléfono/WhatsApp), menú del caso ("Ver compañía"), selector de compañía de los casos (sugiere las del directorio; agregar una crea su ficha).
*   SQL 30 (`sql/2026-09-28_30_companias.sql`): columnas razon_social y cuit en pas_companias (también creó legal_*, que quedaron sin uso) + tabla pas_compania_contactos. Sin correrlo la pestaña avisa y no guarda esos datos.


### 2026-09-28 — Una sola filosofía de interacción + optimización de carga
*   Regla única en toda la app: tocar abre, click derecho da las acciones, arrastrar solo para reordenar (Hoy) o cambiar de etapa (tableros). Detalle en CLAUDE.md → "Filosofía de interfaz".
*   Menú de acciones único (`MenuHost` + `propsMenu`) con teclado (flechas, Escape, tecla Menú) y menús por entidad en `utils/menus.js`. Ahora tienen click derecho: tareas y cobros de Hoy, Agenda, Nuevos del portal, Recepción, Contactos (PAS), Clientes (PAS y sus casos), Casos (tabla y tablero), Expedientes.
*   Expedientes suma vista Tablero por estado (arrastrar = cambiar estado, deja "Pasó a …" en la bitácora, igual que la ficha). Tablero genérico `ui/TableroEtapas.jsx`; los tableros tienen "Mover a" en el menú.
*   Controles unificados: filtros con conteo = `.chip`; cambiar de vista = `.segmentado` (Casos, Expedientes, Análisis, Finanzas).
*   Carga: pestañas con `lazy()`, xlsx y jsPDF bajo demanda, vendors separados. Carga inicial de ~323 KB a ~205 KB gzip (código de la app 86 KB). Se quitó framer-motion (animación por CSS).
*   Hoy: debajo de 1180 px de ancho las dos columnas pasan a una; montos de los KPI sin cortes de línea.
*   Arreglo: el canal realtime de "casos nuevos del portal" se recreaba con el mismo nombre y tiraba la pantalla (nombre único por montaje).


### 2026-09-28 — Filosofía visual en el resto de la app (etapa 2)
*   Todas las tarjetas con fondo `card` y radio md/lg llevan sombra `--sh-1` (43 sitios); las sombras sueltas pasan a `--sh-2/--sh-3`; el input de `theme.js` usa `--r-sm`.
*   Ventanas (fichas y modales): entran con rebote (`modalIn`), el fondo se difumina y el encabezado usa el mismo radio que el panel. Menú de click derecho de vidrio y redondeado. Campos de formulario con transición en hover y foco. Tarjetas de Herramientas se elevan al hover.
*   Click derecho verificado en Tabla y Tablero de Casos (sigue funcionando; el menú se abre con las mismas opciones).


### 2026-09-28 — Filosofía visual en toda la app (redonda, con aire, responde al tacto)
*   Tokens nuevos en `index.css`: radios `--r-xs/sm/md/lg/xl/pill`, elevación `--sh-1/2/3` (reposo, hover, levantado) y movimiento `--ease`/`--spring`. Ya no se escriben radios en número: los ~230 `borderRadius` de los componentes pasaron a `var(--r-*)`.
*   Piezas comunes: `.lift` (sube al hover; lo usa `Boton`, ahora en cápsula), `.tarjeta` / `.tarjeta-lift`, `.panel-vidrio`. Las `card` de Hoy y Análisis llevan sombra. Fondo con dos halos de color muy suaves.
*   Menú lateral flotante de vidrio con ítems que se corren al hover (`.nav-item`); en celular, la barra inferior es una cápsula flotante. El Tablero de Casos pasa a `@dnd-kit` (antes arrastre nativo del navegador, que no andaba en celular): mouse, dedo con pulsación larga y teclado; la tarjeta levantada flota con sombra y las columnas se resaltan al pasar por encima. Misma lógica de cambio de estado de siempre.
*   Listas arrastrables de Hoy: botón "Restablecer orden" (vuelve al orden por vencimiento).


### 2026-09-28 — Hoy: paneles redondos y tarjetas arrastrables
*   "Para hacer" y "Cobros pendientes" pasan a tarjetas redondas (radio 20) sobre paneles de vidrio (`.panel-vidrio`, `.tc-*` en `index.css`): franja de urgencia, hover que se eleva con rebote, asa de arrastre y acción rápida ("Reiteré hoy") que aparece al pasar el mouse. En táctil las acciones quedan siempre visibles; respeta `prefers-reduced-motion`.
*   Drag-and-drop con `@dnd-kit` (mouse, táctil con pulsación larga, teclado con Espacio). El orden elegido se recuerda por navegador en localStorage (`orden:paraHacer`, `orden:cobros`); lo nuevo entra arriba.
*   Componentes nuevos: `ui/TarjetaTarea.jsx` y `ui/ListaOrdenable.jsx` (usa `framer-motion` para la entrada). Dependencias nuevas: framer-motion, @dnd-kit/core, sortable, utilities.


### 2026-09-29 — Cierre de la sesión (PR #74, mergeado)
*   **Qué entró** (detalle en las entradas de abajo): adjuntos del PAS en la ficha · Hoy unificado (etapa 5) · Rutina con objetivos (etapa 6) · ficha más simple (presentación al cliente, honorarios unificados, hilo de Gmail, fechas por etapa, mediación/juicio escondidos) · Finanzas (gastos, facturación, resultado del mes, flujo de caja) · portal PAS renovado (derivar, archivos, documentación enviada, Consultar al estudio, menú Cuenta, Olvidé mi contraseña) · avisos de fecha de pago y "avisarle también al PAS" · PAS interesados con recordatorio único · copia de seguridad con las tablas de ATG Lex.
*   **SQL corridos por el usuario:** 28 y 29 (29/09). URL del portal configurada en Supabase para recuperar la contraseña.
*   **Decisiones tomadas con el usuario:**
    *   Gmail no se integra por API ni se muestra dentro de la app (Google no lo permite): se guarda el **link del hilo** por caso. La búsqueda automática por patente/siniestro se probó y **se sacó** (los hilos no siempre tienen esos datos).
    *   No se agrega el estado "A la firma": alcanza con el aviso de acuerdo **aceptado** hace más de 4 días sin firmar.
    *   Los avisos a cliente y PAS son **botones de WhatsApp con el texto armado**, no envíos automáticos.
    *   El recordatorio a PAS interesados va **a prueba**: si en unos meses el contador muestra que nadie deriva, se saca.
    *   Las comisiones a PAS se quieren dejar de ofrecer de a poco; por ahora se siguen mostrando en el portal.
*   **Mail de derivación que no llegaba (inicio de la sesión):** el código de EmailJS no había cambiado. Quedó en manos del usuario revisar el cupo y el historial de EmailJS y las variables `VITE_EMAILJS_*` en Vercel (no se pudo verificar desde el entorno de desarrollo). Desde esta sesión, si el mail falla, el alta del caso no se corta (el estudio igual recibe la notificación push).
*   **Herramientas "no se ven" en producción:** `main` tiene las 5 desde el PR #73 y compila bien; se le indicó al usuario recargar sin caché o revisar el deploy de producción en Vercel. El merge del #74 genera un deploy nuevo.


### 2026-09-29 — "Olvidé mi contraseña" en el portal; copia de seguridad con las tablas de ATG Lex
*   El usuario corrió los **SQL 28 y 29** y configuró la URL del portal en Supabase (Authentication → URL Configuration).
*   **Portal → Ingreso → "Olvidé mi contraseña":** pide el mail y manda el link de Supabase (`resetPasswordForEmail`, vuelve a `/portal?recuperar=1`). Al volver, el portal abre **"Elegí una contraseña nueva"** (`CambiarPasswordModal` con `recuperacion`, sin Cancelar; se detecta por el evento `PASSWORD_RECOVERY`, `#type=recovery` o `?recuperar=1`). Link vencido o ya usado: el ingreso lo avisa. La ayuda por WhatsApp queda para "no tenés acceso o no te llega el mail".
*   **Copia de seguridad completa:** suma `expedientes`, `plazos`, `dias_inhabiles`, `rutina_items`, `rutina_registro`, `dias_escuela`, `objetivos`, `pas_papelera`, `indices`, `modelos_carta`, `pas_ajustes` y `gastos`. Una tabla que todavía no existe se saltea (queda en `tablas_sin_crear` dentro del archivo) en vez de hacer fallar toda la copia.
*   Probado en Chromium: pedir el link, mensaje de enviado, link vencido.


### 2026-09-28 — Avisos de ofrecimiento y cobro al cliente y al PAS; recordatorio único a PAS interesados
*   **Avisos:** al pasar a "Con ofrecimiento" o "Esperando pago" ya se proponía el WhatsApp al cliente; ahora, después de mandarlo, aparece **"Avisarle también al PAS →"** (misma caja, plantilla "Novedad del caso"). En Hoy → Para hacer, **"Fecha de pago"**: casos en Esperando pago cuya fecha estimada (firma + plazo) es mañana, hoy o ya pasó, sin la indemnización tildada: "confirmalo y avisale al cliente y al PAS".
*   **PAS interesados** (pregunta 16, aceptada a prueba): "Registrar contacto" suma **"Interesado"** (queda en Contactados, se guarda como resultado `interesado` en `pas_historial`, sin SQL). A los 30 días sin derivar aparece en **Contactos → "Para recordar"** con **"Mandar recordatorio"** (WhatsApp con un texto útil, `mensajes.textoRecordatorio`) o "No mandar"; cualquiera de los dos lo saca de la lista (resultado `recordatorio_interesado`) y no vuelve a aparecer. Arriba de la lista: "De N recordatorios enviados, M derivaron", para decidir si sirve. Filtro **"Interesados"** en Contactos. En Hoy → Prospección del día, cuántos hay para recordar.
*   Probado en Chromium con la página de prueba: contacto "Interesado", lista Para recordar, mandar y salir de la lista, contador de conversión.


### 2026-09-28 — Portal PAS: revisión completa (SQL 29 ✅ ejecutado el 29/09)
*   **Derivar un caso** (`portal/NuevoCasoModal.jsx`, reescrito): etiquetas como el resto de la app; patente y DNI marcados "recomendado" (avisa si faltan: sin ellos el cliente no sigue su caso ni manda documentación por el link); **aviso de patente ya derivada** por ese PAS; compañía con **buscador** (conocidas de Argentina + las que ya tienen casos, `utils/companias.js`); fecha del siniestro no puede ser futura; Esc cierra.
    *   **Errores separados:** si no se guarda el caso, dice que no se guardó nada (antes decía "el caso se guardó, pero…" aunque no se hubiera guardado) y el borrador queda. Si el caso se guardó y falla algún archivo, lo avisa con los nombres.
    *   **Confirmación:** "Caso derivado" + **"Avisale a tu cliente"** (WhatsApp del PAS al cliente contando que el estudio lo va a contactar y, con patente y DNI, el link para seguir el caso y mandar la documentación) + "Derivar otro" / "Listo".
*   **Archivos** (`portal/SelectorArchivos.jsx`, en el alta y en cada caso): "Sacar foto" (solo en pantallas táctiles) y "Elegir archivos", lista con quitar, aviso de PDF de más de 15 MB. `subirArchivosYNotificar` **achica las fotos** (mismo `comprimir` que lo del cliente), devuelve `{ subidos, fallidos, avisoEnviado }` y **si el mail falla no corta** (antes cortaba el alta).
*   **Tarjeta del caso:** "Detalle y documentación" muestra **"Documentación que mandaste"** (requiere el SQL 29) y "Enviar N archivos al estudio". **"Consultar al estudio"**: WhatsApp al estudio (`mensajes.TELEFONO_ESTUDIO`) con el caso identificado. **"Generar escrito"** solo hasta Reclamado. Arreglado: "Pasale el seguimiento al cliente" miraba mal el DNI (sacaba la letra D en vez de lo que no es número).
*   **Inicio del portal:** "Próximo cobro" y "Próximos cobros" usan la misma fecha que la tarjeta (firma + plazo, `fechaPagoEstimada`); antes decía "fecha a confirmar" aunque la tarjeta tuviera fecha. El botón flotante "Derivar caso" (celular) **se esconde al bajar** y vuelve al subir, así no tapa las tarjetas. Encabezado con menú **"Cuenta"** (instalar app, modo oscuro, cambiar contraseña, salir) en vez de íconos sueltos. "Plazos por compañía" solo con datos de 3 compañías o más.
*   **Ingreso:** formulario real (Enter y autocompletar del navegador), etiquetas normales y **"¿Olvidaste la contraseña o todavía no tenés acceso? Escribinos por WhatsApp"**. Pendiente del usuario: el "Olvidé mi contraseña" automático necesita configurar en Supabase (Authentication → URL Configuration) la dirección del portal.
*   `sql/2026-09-28_29_portal_ver_adjuntos.sql`: política `pas_ve_adjuntos` (el PAS lista solo su carpeta del bucket `adjuntos`). Si alguna vez se vuelve a correr el SQL 07 (borra las políticas de Storage), correr el 29 después. Probado en Postgres 16.
*   Probado en Chromium con la página de prueba (Supabase simulado), compu y celular: validación, patente repetida, alta con archivo y confirmación, enviar documentación desde el caso, lista de lo enviado, menú Cuenta, botón flotante al bajar/subir e ingreso.


### 2026-09-28 — Finanzas: gastos, facturación y resultado del mes; hilo de Gmail del caso (SQL 28 ✅ ejecutado el 29/09)
*   **Pestaña Finanzas** (menú, entre Clientes y Análisis; en celular, en "Más"; `TabFinanzas.jsx`, `finanzas/*`, `utils/finanzas.js`):
    *   **Mes** (con flechas para ir a meses anteriores): honorarios cobrados, comisiones pagadas a PAS, gastos y **resultado** (honorarios − comisiones − gastos); tabla de los últimos 6 meses; gastos por categoría; lista de gastos del mes con alta/edición/baja.
    *   **Gastos** (`gastos`, SQL 28): categoría (matrícula, aportes, mediaciones, cartas documento, tasas y sellados, movilidad, software y suscripciones, otros), monto, detalle, fecha, **"se repite todos los meses"** (desde la fecha, con "hasta" opcional) y **caso opcional** para la ganancia neta por caso.
    *   **Facturación:** sin facturar (se factura ahí mismo con **número** y fecha), facturado sin cobrar (en rojo después de 30 días; "Marcar cobro" abre el caso en Montos) y cobrados con su **neto** (honorarios − comisión − gastos del caso).
    *   **Flujo de caja** se mudó de Análisis a Finanzas (mismo componente `analisis/AnalisisCaja.jsx`). Análisis queda con Resumen, Compañías, PAS y Etapas. En Hoy, "Ver todos" de cobros y el link de abajo llevan a Finanzas.
*   **Ficha:** "Factura de honorarios" suma el **número de factura**; en Resumen, **"Hilo con la compañía"** (`caso/HiloGmail.jsx`): se pega una vez el link de la conversación de Gmail y después se abre con "Abrir el hilo en Gmail".
*   `sql/2026-09-28_28_finanzas.sql`: tabla `gastos` (solo administrador) y columnas `pas_casos.nro_factura` y `pas_casos.hilo_gmail`. Sin el SQL: Finanzas avisa y no permite cargar gastos; la ficha avisa en el número de factura y en el hilo (se guarda igual el resto). Probado en Postgres 16 (dos veces, y el control de "hasta" ≥ fecha).
*   La copia de seguridad completa (`copiaSeguridad.TABLAS_COPIA`) todavía no incluye `gastos` (ni las tablas de ATG Lex): sumarlas cuando estén todos los SQL corridos, porque una tabla que falta hace fallar la copia.
*   Probado en Chromium con la página de prueba (Supabase simulado), compu y celular: resultado del mes, gasto fijo con caso, facturar con número, flujo de caja, hilo de Gmail y número de factura en la ficha.


### 2026-09-28 — Presentación al cliente y ficha más simple
*   **Presentate al cliente** (ficha → Resumen, mientras el caso está en Doc. pendiente o Iniciado y no hay `fecha_contacto_asegurado`): botón que abre el WhatsApp de "Primer contacto" con quién sos, qué PAS lo derivó ("Juan, tu productor de seguros"), la documentación que hace falta y, si hay patente y DNI, **el link a la vista del cliente para que la suba él mismo** (llega a Hoy → Documentación recibida). Al abrir WhatsApp queda registrada la fecha de contacto; "Ya me presenté" la marca sin mandar nada. La plantilla "Pedir documentación" también trae el link (`mensajes.clientePuedeEntrar`, `comoMandarDocs`). `AvisarWhatsApp` suma `plantillaInicial`, `onEnviado` y `onCerrar`.
*   ~~Mails del caso en Gmail~~ (buscar por patente/siniestro/asegurado): **se sacó** a pedido del usuario, porque los hilos con la compañía no siempre mencionan esos datos. Gmail no se puede mostrar dentro de la app (Google lo bloquea).
*   **Honorarios unificados:** queda un solo monto, "Mis honorarios" (`monto_cobro_yo`, en Montos). `monto_honorarios` ya no se edita: al abrir un caso viejo que solo tenía ese, pasa a "Mis honorarios", y al guardar se copia igual (compatibilidad). El estado (sin facturar / facturado / cobrado) **ya no se elige**: sale de las fechas (`metricas.estadoHonorarios`); la sección pasa a "Factura de honorarios" con solo la fecha de factura. El cobro se sigue tildando en Pagos.
*   **Fechas según la etapa** (`SeccionFechas`): se ven las de las etapas a las que llegó el caso y la siguiente, más las que ya tienen fecha; el resto con "Ver todas las fechas". Mediación y juicio solo si el caso está ahí. "Fecha de pago" pasa a **"Pago estimado (según el acuerdo)"** (con "Según firma + plazo: … Usar esta") e "Indemnización pagada" a **"Cobro efectivo de la indemnización"**.
*   **Mediación y Juicio escondidos en la línea de etapas** hasta que el caso esté ahí; "+ Mediación o juicio" los muestra. En celular los botones bajan a otra línea.
*   **Hoy → Para hacer:** "A la firma" (aceptado hace más de 4 días sin firma, `DIAS_A_LA_FIRMA`) y "Dato faltante: monto reclamado" (casos activos después de Doc. pendiente). En Montos, el campo avisa si falta.
*   Probado en Chromium con la página de prueba (Supabase simulado), compu y celular.


### 2026-09-28 — Hoy unificado y pestaña Rutina con objetivos (etapas 5 y 6 del plan ATG Lex)
*   **Hoy:**
    *   **"Ahora toca"** (`dashboard/AhoraToca.jsx`): el bloque de la rutina en curso (o el próximo) con sus tareas para tildar; al terminar los bloques, cuántas quedan sin tildar. Al lado, **Objetivo anual** (el primero medible del año) con su anillo. Sin rutina ni objetivos, una línea "Ir a Rutina".
    *   **Para hacer** suma los **plazos procesales y escritos pendientes** de la tabla `plazos` (expedientes abiertos y casos PAS), con el chip de días hábiles / "Colgado N d"; tocar uno de un expediente abre su ficha en Expedientes (`TabExpedientes` recibe `abrirId`).
    *   **Pedir respuesta** (`metricas.VENTANA_RECLAMO`): casos en Iniciado sin "Primer pedido de respuesta" aparecen desde el día 7 ("ya podés pedirle respuesta a…") y vencen el 14; pasado eso, "se pasó la ventana".
    *   **Prospección del día** (`dashboard/ProspeccionHoy.jsx`, `ui/BarraMeta.jsx`): WhatsApp a PAS N de 15 y mails de presentación N de 30 (del historial de hoy), con "Seguir en Contactos".
*   **Rutina** (pestaña nueva en el menú; en celular, en "Más"; `TabRutina.jsx`, `rutina/*`, `utils/rutina.js`, `utils/objetivos.js`, `hooks/useRutina.js`). Usa las tablas del SQL 25, sin SQL nuevo.
    *   **Día / Semana / Mes:** checklist por bloques con horario (el bloque en curso se marca "Ahora"), prioridad (imprescindible se ve en rojo) y accesos directos (pestañas de la app, Gmail, PJN, MEV). Lo tildado va a `rutina_registro` con la fecha del día, el lunes o el 1 del mes. Las tareas semanales y mensuales con día aparecen desde ese día hasta que termina el período.
    *   **Listas de hoy** (automáticas): preparar para mañana (mediaciones/audiencias de la agenda), clientes sin novedades hace 15 días (según el último mensaje al cliente), documentación pendiente, ofrecimientos sin respuesta y escritos colgados. Tocar una fila abre el caso o el expediente.
    *   **Días de escuela** (Editar rutina): rango de fechas + horario (+ fines de semana opcional). Lo que choca: imprescindible queda con aviso, importante pasa a la hora de salida, postergable va a "Hoy no, por la escuela".
    *   **Editar rutina:** alta/edición/baja de tareas, pausar sin borrar, y **"Cargar rutina sugerida"** (arranque con PJN/MEV/mails, siniestros, prospección, escritos, cierre, revisión semanal y cierre del mes).
    *   **Objetivos** del mes, trimestre, semestre y año en curso. Medibles: casos nuevos, casos cobrados, honorarios cobrados (neto), PAS contactados, PAS derivando (90 días), días de la derivación al cobro (mediana, meta a la baja) y rutina cumplida (% de lo diario tildado de lunes a viernes). Los demás se tildan a mano. **Anillo** con lo hecho (verde a tiempo, naranja un poco atrás —80 % del ritmo—, rojo muy atrás), **rayita** de dónde deberías estar hoy y frase ("a este ritmo cerrás el año en…").
*   **Queda pendiente del plan:** mostrar los objetivos medibles también en Análisis.
*   Probado en Chromium con una página de prueba (Supabase simulado en memoria, datos de ejemplo), en compu y celular: Hoy con plazos, ventana 7–14 y prospección; abrir un expediente desde Hoy; cargar la rutina sugerida, tildar, días de escuela reacomodando bloques, objetivos medibles y manuales, editar tarea. **Falta probarlo contra la base real.**


### 2026-09-28 — Adjuntos del PAS en la ficha del caso
*   **Ficha → Documentos → "Adjuntos del PAS"** (`caso/AdjuntosPAS.jsx`, `utils/adjuntosPas.js`): lista lo que el PAS adjuntó desde el portal (bucket `adjuntos`, lo mismo que llega linkeado en el mail) con **Ver**, **Descargar** (a la PC, con su nombre original), **A la carpeta** (si hay carpeta vinculada; no pisa: "nombre (2)") y **Descargar todo**. No se borran de la nube (los links del mail siguen andando).
*   Desde ahora `subirArchivosYNotificar` recibe `casoId` y guarda en `adjuntos/<pas_id>/<pas_casos.id>/`; lo usan `NuevoCasoModal` (alta) y `PortalCasoCard` (documentación nueva). La política de Storage ya lo permite (primera carpeta = `mi_pas_id()`), sin SQL.
*   Los adjuntos anteriores quedaron sueltos en `adjuntos/<pas_id>/` sin caso: se ven en la ficha de cualquier caso de ese PAS, plegados, en "Anteriores de este PAS, sin caso asignado".


### 2026-09-28 — Herramientas: escáner, plazos, intereses y carta documento (SQL 27 ✅ confirmado el 29/09)
*   **Escáner** (tipo CamScanner): sacar fotos con el celular o elegirlas, detección automática de la hoja, esquinas ajustables a mano, corrección de perspectiva, filtros Mejorada (sin sombras, fondo blanco) / Original / Grises / Blanco y negro, rotar, ordenar, "filtro para todas", calidad Normal o Liviana y "Guardar PDF…". Fotos del celular derechas (EXIF).
*   **Calculadora de plazos:** días hábiles judiciales o corridos, jurisdicción CABA / PBA / Federal, vencimiento, plazo de gracia, días que no se contaron, conteo día por día y "Copiar texto". Modo "días entre dos fechas".
*   **Intereses y actualización:** capital + dos fechas → tasa activa BNA (interés simple con la tasa vigente cada día), IPC (relación de índices mensuales; si el mes final no se publicó, llega al último y lo avisa), IPC + 3% anual (puro, sobre el capital actualizado) e ICL. Detalle y "Copiar texto" por método. Datos en `indices`: IPC e ICL con "Actualizar desde internet" (no se pudieron verificar las APIs desde el entorno de desarrollo: si fallan, "Pegar desde Excel"); la tasa activa BNA se carga a mano (tasa y desde cuándo rige). **No se cargó ningún dato histórico inventado.**
*   **Carta documento:** texto posicionado para el formulario preimpreso de Correo Argentino (oficio). Caso opcional que completa remitente (el cliente) o "Yo (el estudio)" (se guarda en `pas_ajustes`), destinatario (la compañía; recuerda su domicilio en `pas_companias`), modelos base (intimación de pago, reclamo de tercero, art. 56) y propios (`modelos_carta`), contador de renglones (máximo 15), vista previa real, "Imprimir" (oficio, escala 100 %) y "Guardar PDF…". Ajuste de impresora en mm guardado por compu.
*   Probado: posiciones de la carta comparadas palabra por palabra con el PDF de ejemplo (mismos cortes de renglón y posiciones; la fecha queda ~0,4 mm corrida); cálculos de intereses contra cuentas a mano; SQL 27 en Postgres 16 (dos veces); las 4 herramientas en la app real en Chromium con Supabase y APIs simuladas, en compu y celular (plazos con el feriado del 12/10, detección de la hoja a menos de 10 px). **Falta:** probar las APIs reales de IPC/ICL desde el navegador y una impresión real sobre el formulario.
*   **Pendiente del plan ATG Lex:** etapa 5 (Hoy unificado) y etapa 6 (**Rutina** con objetivos): las tablas existen desde el SQL 25, falta la pantalla. (Hechas el 28/09, ver arriba.)


### 2026-09-28 — Pestaña Herramientas con Editor de PDF; guardar del Gestor; nuevo mensaje a PAS
*   **Herramientas** (menú lateral; en celular, en "Más"): pestaña pensada para ir sumando herramientas. La primera es el **Editor de PDF**, independiente de los casos: juntar PDFs e imágenes, ordenar, rotar y sacar páginas, quedarse con algunas, firma/sello/imagen sobre una página (con "Quitar fondo blanco" para firmas fotografiadas en papel), comprimir y guardar eligiendo la carpeta. Todo en el navegador, nada se sube. Dependencia nueva: `pdfjs-dist` 4.10 (chunk aparte, se baja al abrir el editor).
*   **Gestor de PDF del caso:** ya no hay que "Generar" primero. "Guardar en la carpeta del caso" guarda en un click (pregunta si va a pisar un archivo con el mismo nombre) y "Guardar como…" abre el explorador parado en la carpeta del caso. Las fotos del celular ahora salen derechas (orientación EXIF).
*   **Mensaje de WhatsApp a PAS** (`formatters.waLink`, botones de Contactos): texto nuevo, que menciona el padrón de la SSN y los reclamos de terceros. El nombre sigue siendo la segunda palabra del contacto (`primerNombre`: "APELLIDO NOMBRE" → Nombre).
*   Probado en Chromium con la app real (Supabase simulado), en compu y celular: PDF de 3 páginas + foto, rotar/sacar/mover, firma con fondo quitado (sale con transparencia real), guardar todo y solo algunas, compresión de un escaneo de 7,4 MB a 1,5 MB en ~3 s, y el orden explorador → armado → escritura. La posición de la firma se verificó en páginas rotadas 0/90/180/270° con otro motor (PyMuPDF). El explorador de archivos nativo y la carpeta real no se pueden automatizar: se probaron con dobles.


### 2026-09-28 — Papelera de casos y "Deshacer" (SQL 26 ✅ confirmado el 29/09)
*   **Eliminar un caso ya no es definitivo:** pide confirmación, lo saca de la vista y muestra abajo "Caso de X eliminado · **Deshacer**" (8 s). Si no, queda en **Casos PAS → Papelera** 30 días, con "Recuperar". Después se borra solo.
*   `sql/2026-09-28_26_papelera.sql`: tabla `pas_papelera` (solo administrador) y funciones `eliminar_caso(caso_id)` / `restaurar_caso(papelera_id)`. Eliminar guarda una copia completa (caso, bitácora, agenda, ofertas, contacto en la compañía, plazos, documentación del cliente y el vínculo con expedientes) y borra, todo en una sola operación: ya no se puede perder la bitácora si algo falla a mitad de camino. Recuperar lo vuelve a crear igual (mismo id). El trigger `aviso_caso_nuevo` se recrea para que recuperar un caso del portal no mande la notificación de "caso nuevo". Cron diario `vaciar_papelera` (4:00 hs) borra lo de más de 30 días.
*   La ficha guarda los cambios pendientes antes de eliminar, así "Deshacer" recupera la última versión.
*   Mientras no se corra el SQL 26, Eliminar avisa "Falta correr el SQL 26 (papelera)" y no borra nada.
*   Probado: el SQL contra un Postgres 16 local con Supabase simulado (eliminar, recuperar idéntico, doble recuperación, no-admin y anon bloqueados, aviso push, vaciado de 30 días, se puede volver a correr) y la app real en Chromium con la red simulada, en compu y celular (eliminar desde el menú y desde la ficha, Deshacer, Papelera y Recuperar). **Falta probarlo contra la base real.**


### 2026-09-28 — Gestor de PDF, vista previa al pasar el mouse, click derecho y Eliminar en la ficha
*   **Vista previa al pasar el mouse** por un archivo de la carpeta local (PDF, JPG, PNG), para recategorizar sin abrir cada uno.
*   **Gestor de PDF** (Documentos → carpeta vinculada → "Gestor de PDF"): arma un solo PDF con los PDFs e imágenes de la carpeta (orden sugerido según `TIPOS_DOC`), permite excluir, reordenar, rotar y sumar imágenes de la PC; portada con datos del caso + índice y pie "ATG Lex Solutions · N / total". Se guarda en la carpeta del caso o se descarga. Dependencia nueva: `pdf-lib` (chunk aparte, ~180 KB gzip, se baja solo al usarlo).
*   **Click derecho** (`ui/MenuContextual.jsx`): en Casos PAS, tabla y tablero (abrir ficha, ver resumen, copiar patente / N° de siniestro, eliminar) y en los archivos de la carpeta (ver, renombrar, categorizar como…).
*   **Eliminar caso** vuelve a estar a mano: en la ficha completa (abierta desde Casos PAS o el buscador) y en el click derecho del tablero. Antes solo estaba en la fila desplegada de la tabla. Si Supabase falla, avisa y el caso queda en la lista (antes desaparecía igual).
*   **Arreglo:** la vista previa y el Gestor de PDF se renderizan con portal; dentro de la ficha (`transform`) quedaban corridos y recortados.
*   Probado en Chromium con una página de prueba (archivos y Supabase simulados): vista previa de PNG/JPG/PDF, menú, PDF generado (portada + páginas + pie), borrado con error y sin error. **No probado contra la base real:** Eliminar desde la ficha y guardar el PDF en una carpeta real (File System Access no se puede automatizar).


### 2026-09-26 — Pestaña Expedientes y su ficha (etapa 4 del plan ATG Lex)
*   **Menú:** "Casos" pasa a **"Casos PAS"** y aparece **"Expedientes"** (ícono balanza). En celular, Expedientes está en "Más".
*   `TabExpedientes.jsx`: lista ordenada por lo que vence primero; chips Activos / Plazo esta semana (≤ 5 días hábiles o vencido) / Escritos pendientes / Paralizados / Visibles al cliente / Todos; búsqueda por carátula, cliente, contraparte, número o juzgado; columna "Próximo" con el chip del plazo o escrito más cercano. Filas de dos líneas en celular. Estado vacío con "Nuevo expediente".
*   `expediente/FichaExpediente.jsx`: alta (solo Datos + "Crear expediente") y ficha con autoguardado (1,2 s, como la de casos). Encabezado con estado (cambiarlo queda en la bitácora) e interruptor **"Visible para el cliente"** (al prenderlo genera el código de acceso; la vista del cliente es la etapa 7). Pestañas: **Resumen** (próxima acción, lo que viene, mensaje al cliente, últimos movimientos), **Datos** (expediente, partes, honorarios y notas; eliminar), **Plazos** y **Escritos** (`expediente/ListaPendientes.jsx`), **Documentos** (carpeta local, mismo componente que los casos) y **Bitácora** (tabla `acciones` con el id del expediente).
*   **Plazos:** al cargar uno se ve el vencimiento en vivo, qué días no se contaron y el plazo de gracia; se guarda con `vence` calculado. "Cumplido" / "Presentado" / "Reabrir" / borrar; cargar, cumplir o presentar deja nota en la bitácora. **Escritos:** fecha objetivo propia; chip "Colgado N d" cuando se pasa.
*   `utils/expedientes.js` (datos y cálculos), `hooks/useCalendarioJudicial.js`, `expediente/ChipPendiente.jsx`.
*   Probado con una página de prueba local (datos de ejemplo, sin base): ficha en compu y celular, cálculo con el feriado del 12/10, chips, alta y código de acceso. **No se pudo probar contra la base real** (la app pide cuenta y PIN): falta probar crear, editar y borrar un expediente y sus plazos en producción.


### 2026-09-26 — Motor de plazos procesales (etapa 3 del plan ATG Lex)
*   `utils/plazos.js` (funciones puras): `calcularVencimiento` (hábiles judiciales desde el día siguiente a la notificación; corridos que caen en inhábil pasan al primer hábil), `diasSalteados` (feriados e inhábiles que no se contaron, para explicarlo), `plazoDeGracia` (día hábil siguiente; 2 primeras horas en Nación/CABA, 4 en PBA), `habilesHasta` y `describirPlazoHabil` (chip "3 días háb.", "Vence hoy", "Vencido hace 2 d háb."), `COMPUTOS`, `CLASES_PLAZO` (fatal / ordinatorio / propio).
*   `utils/calendarioJudicial.js`: `cargarCalendarioJudicial()` junta los feriados nacionales de la API argentinadatos (año anterior, actual y siguiente; guardados 30 días en el navegador; si la API falla usa los fijos y marca `aproximado`) y la tabla `dias_inhabiles` (por jurisdicción). La API incluye los días no laborables con fines turísticos (23/03, 10/07 y 07/12 en 2026), que se toman como inhábiles.
*   Probado con los feriados reales de 2026: 15 casos (fin de semana, feriado 12/10, inhábil solo PBA, corridos que caen domingo, gracia, vencidos vistos en fin de semana).
*   **Fechas al cambiar el estado** (`flujoEstados.fechasAlCambiarEstado`), con la definición nueva: **Iniciado** completa "Inicio de reclamo"; **Reclamado** completa "Primer pedido de respuesta" (`fecha_reclamo`) y también el inicio si estaba vacío. Antes Reclamado completaba el inicio. La fila desplegable de Casos ahora también guarda `fecha_reclamo`; la ficha lo muestra en Datos → Fechas como "Primer pedido de respuesta".


### 2026-09-26 — SQL 25: base de ATG Lex (etapa 2; ✅ ejecutado el 26/09)
*   `sql/2026-09-26_25_atg_lex.sql`. Tablas nuevas, solo administrador: `expedientes`, `plazos` (plazos procesales y escritos, de un caso PAS o de un expediente), `dias_inhabiles` (feria y días inhábiles; trae cargada la feria de enero 2027), `rutina_items`, `rutina_registro`, `dias_escuela`, `objetivos`.
*   `pas_eventos` (agenda): el evento puede ser de un caso PAS **o** de un expediente (`expediente_id`; `caso_id` deja de ser obligatorio).
*   `pas_casos.fecha_doc_completa`: la completa un trigger cuando el caso sale de Documentación pendiente (no si pasa a Desistido) y no se puede borrar con un guardado viejo. Las fechas de Iniciado y Reclamado las va a completar la app al cambiar el estado (se editan a mano y el autoguardado las pisaría si lo hiciera la base).
*   `pas_historial`: `canal`, `version_mensaje`, `respuesta` (respondio / interesado / no_interesado) y `respuesta_fecha`.
*   Los feriados nacionales los trae la app (API argentinadatos, como Agenda Legal); la feria de invierno se carga en `dias_inhabiles` cuando la fijen.


### 2026-09-26 — La app pasa a llamarse ATG Lex (etapa 1 del plan ATG Lex)
*   Nombre visible **"ATG Lex"** en: título de la pestaña, manifiesto de la app instalable (nombre, nombre corto y descripción), menú lateral, pantalla de ingreso, notificaciones (`sw.js` y función `notificar`), texto del mail de documentación del cliente y descripción de los eventos de Google Calendar. El portal PAS y "Mi reclamo" no cambian.
*   Siguen igual: el repo, el proyecto de Vercel y la URL `pas-tracker20.vercel.app`, y el nombre del paquete.
*   **Pendiente del usuario:** redesplegar la función `notificar` en Supabase para que las notificaciones digan "ATG Lex" (`supabase functions deploy notificar`). En la app instalada, el nombre nuevo aparece cuando Chrome actualiza el manifiesto (puede tardar un día) o al reinstalarla.


### 2026-09-26 — Plan ATG Lex: Agenda Legal se integra acá (APROBADO, en curso)
*   **Decisión:** una sola app. Agenda Legal (repo `Aletorresok/CalendarioLegal`, Supabase propio) se absorbe y se da de baja al final. Su sync con esta app escribía la columna legacy `compania` con la clave anon (roto con RLS).
*   **Expedientes** (casos que no son de seguros) en una tabla nueva `expedientes`, separada de `pas_casos` para no mezclarlos con el RLS del portal PAS. Ficha con Resumen / Datos / Plazos / Escritos / Documentos / Bitácora. Vista del cliente **caso a caso** (interruptor, apagado por defecto; ingreso con DNI + código del expediente).
*   **Plazos procesales** en tabla compartida (caso PAS o expediente) con cómputo en días hábiles judiciales (feriados y feria), portado de Agenda Legal. **Escritos pendientes** con fecha objetivo propia; la app insiste cuando se pasa.
*   **Rutina** (pestaña nueva): Diaria / Semanal / Mensual / Anual. Bloques con horario, prioridad (imprescindible / importante / postergable), checklist y accesos directos; listas automáticas (clientes sin novedades hace 15 días, documentación pendiente, ofrecimientos sin respuesta, escritos colgados); "Preparar audiencia" el día anterior. **Días de escuela:** rango de fechas + horario; la rutina se reacomoda según prioridad. **Anual:** objetivos del mes, trimestre, semestre y año; línea "Objetivo anual" en Hoy; los medibles también en Análisis. Cada objetivo medible se ve como **anillo coloreado** (hecho vs. lo que falta en gris), con una **marca de "dónde deberías estar hoy"** (verde si vas a tiempo, naranja si vas un poco atrás, rojo si vas muy atrás) y una **frase útil** calculada ("a este ritmo cerrás el año en…", "hay 4 PAS dormidos que derivaban"). KPIs propuestos: PAS activos derivando (90 días), honorarios cobrados, casos nuevos, casos cobrados, tiempo hasta el cobro (meta a la baja), rutina cumplida. Los objetivos sin número se tildan a mano.
*   **Hoy unificado:** "Ahora toca", plazos y escritos de casos PAS y expedientes juntos, prospección del día (15 WhatsApp + 30 mails).
*   **Métricas (definidas con el usuario el 26/09):**
    *   **Etapas del inicio:** Derivación → Documentación completa (fecha nueva, se registra sola cuando se completa la documentación o el caso sale de Documentación pendiente) → **Iniciado** (cargó el reclamo o pidió fecha de mediación si se saltea la etapa administrativa) → **Reclamado** (primer contacto a la compañía pidiendo respuesta). Regla: ese primer pedido va **entre 7 y 14 días después de Iniciado**; Hoy avisa al día 7 ("ya podés pedir respuesta") y al 14 ("vence"). Métricas: derivación → documentación completa (depende del cliente), documentación completa → iniciado (depende del estudio), derivación → iniciado, % de primeros reclamos dentro de la ventana 7–14.
    *   **Prospección como embudo:** Contactado → Respondió → **Interesado** (categoría nueva: "me va a tener en cuenta") → **Derivador** (con el primer caso, automático). Tasas de respuesta, de interés y de conversión, **por versión del mensaje de primer contacto** (para saber si un mensaje nuevo funciona mejor). El canal se guarda solo según el botón usado (WhatsApp o Mail); la respuesta se anota a mano. Interesados que no derivan en 30 días → lista de seguimiento.
    *   **Compañía:** iniciado → ofrecimiento, ofrecimiento → aceptación, firma → pago vs. plazo del convenio, derivación → cobro, % desistidos, % mediación/juicio, mejora entre primer ofrecimiento y final. Todo abierto por aseguradora.
    *   **PAS:** casos derivados, % que termina cobrado, honorario promedio, desistidos, tiempo de documentación de sus clientes.
    *   Cada tiempo muestra la mediana, la tendencia contra el período anterior y con cuántos casos se calcula. Viven en Análisis (pestaña nueva **Prospección**, más Compañías y PAS); cualquiera se puede elegir como objetivo en Rutina → Anual.
*   Queda afuera la "organización personal" de Agenda Legal (objetivos personales, hábitos, ideas).
*   **Etapas:** 1) nombre ATG Lex ✅ · 2) SQL (expedientes, plazos, feriados, rutina) ✅ · 3) motor de plazos ✅ · 4) Expedientes + ficha ✅ · 5) Hoy unificado ✅ · 6) Rutina ✅ (falta: objetivos en Análisis) · 7) vista del cliente para expedientes · 8) migración de datos, plantillas y baja de Agenda Legal.
*   Propuesta visual (HTML con los tokens de la app) aprobada el 26/09.


### 2026-09-26 — Condiciones de cada compañía, en una sola tabla
*   Análisis → Compañías: "Reclamo quieto: margen por compañía" y "Condiciones de cada compañía" quedan unificadas en **"Condiciones de cada compañía"** (`analisis/CondicionesCompanias.jsx`): una fila "General" (reclamo quieto por defecto) y, por compañía, **Reclamo quieto (días) · Honorarios (%) · Plazo de pago (días)**, con el detalle de casos, cuánto suele tardar en ofrecer y qué % de honorarios pagó en tus casos. Mismos datos y misma forma de guardar (al salir del campo). En el celular cada campo lleva su etiqueta. Se borran `MargenCompanias.jsx` y `analisis/HonorariosCompanias.jsx`.


### 2026-09-26 — Arreglo: Análisis dejaba de cargar ("q is not a function")
*   En `analisis.proyeccion`, el plazo habitual de la compañía (PR #61) usaba el mismo nombre que la función del plazo hasta el cobro (`plazoCia`) y la pisaba: Análisis se rompía al calcular la proyección. Renombrado a `plazoHabitual`. Probadas las cinco vistas de Análisis.


### 2026-09-26 — Plazo de pago editable (y por compañía) y % de comisión por PAS (SQL 24 ejecutado)
*   **Plazo de pago del convenio** (`pas_casos.plazo_pago`, días): ahora se edita en la ficha → Datos → Fechas ("Plazo de pago (días)"), junto con **"Firma del convenio"** (`fecha_firma`). Antes no había dónde cargarlos.
*   **Plazo habitual por compañía** (`pas_companias.plazo_pago_dias`, SQL 24): se configura en Análisis → Compañías → **"Condiciones de cada compañía"** (junto con el % de honorarios) o en la ficha → Contacto en la compañía. Se **copia al caso** cuando el caso no tiene plazo y se carga la aceptación o la firma (ficha) o pasa a Esperando pago (ficha, fila de Casos y tablero). La proyección también lo usa si el caso no tiene plazo.
*   **% de comisión por PAS** (`pas_comisiones`, SQL 24, solo administrador): se carga en **Clientes → fila desplegada del PAS → "Comisión %"**. Vacío = ese PAS no cobra comisión. Al cargar **Mis honorarios** en un caso (ficha o fila de Casos) la **comisión se calcula sola** con ese % (se puede corregir a mano). En Montos, debajo de Comisión PAS, dice qué % se usa. La proyección usa el % del PAS (sin % = sin comisión) cuando el caso no tiene comisión cargada.
*   **SQL 24** (`sql/2026-09-26_24_plazo_y_comision.sql`, ✅ ejecutado el 26/09).
*   El plazo de "factura + 30 días" para estimar el cobro de honorarios sigue fijo (`DIAS_FACTURA`).


### 2026-09-26 — ¿Quién tiene la pelota?, ¿conviene mediar? y proyección "si todo sale bien" (SQL 23 ejecutado)
*   **¿Quién tiene la pelota?** (`utils/pelota.js`): Doc. pendiente = esperando al cliente; Iniciado y Con ofrecimiento = vos; Reclamado y Esperando pago = la compañía; Mediación y juicio, aparte. Una próxima acción vencida la pasa a vos. **Casos:** chips "Te toca a vos", "Esperando al cliente", "Esperando a la compañía", "Mediación o juicio". **Hoy:** "N te tocan a vos" en el KPI En gestión (lleva a Casos). **Análisis → Etapas** (primera sección): cuántos casos tiene cada uno hoy y **días promedio por caso que la tuvo cada uno** (con los cambios de estado registrados; el tramo desde la derivación hasta el primer cambio cuenta solo si salía de Doc. pendiente o el caso es posterior al 25/09/2026), por compañía; sin cambios registrados, una aproximación con las fechas del expediente.
*   **¿Conviene ir a mediación?** (Análisis → Compañías, `analisis.comparativaMediacion`): casos cobrados en tres grupos (arreglo sin mediación / con mediación / con juicio) con % del reclamo cobrado, días de derivación a cobro, honorarios netos y, con mediación, cuánto más que la última oferta anterior a la mediación (historial de ofertas). Filtro por compañía.
*   **Honorarios que paga cada compañía** (Análisis → Compañías, `analisis/HonorariosCompanias.jsx`): % sobre la indemnización, editable (se guarda al salir), en `pas_companias.honorarios_pct` (**SQL 23**). Vacío = el que surge de tus casos cobrados con esa compañía, o el de todas.
*   **Proyección "si todos los casos en curso salen bien"** (Análisis → Flujo de caja, al final, recuadro punteado con la marca ESTIMADO; `analisis.proyeccion`): no se mezcla con lo cobrado. Por caso en curso sin honorarios cobrados: indemnización = acordado, o reclamado × % que suele cobrarse con esa compañía; honorarios = los cargados, o indemnización × % de la compañía; comisión = la cargada o la proporción habitual; cuándo = fecha comprometida de pago, o derivación + lo que suele tardar la compañía hasta el cobro de honorarios (lo atrasado va al mes actual). Total, por mes (6 meses + después), "con tu tasa de cobro" (cobrados / cerrados) y detalle de cómo se calculó cada caso.
*   **SQL 23** (`sql/2026-09-26_23_honorarios_companias.sql`, ✅ ejecutado el 26/09): columna `honorarios_pct` en `pas_companias`.


### 2026-09-26 — Incumplimientos de pago; ofrecimientos nuevos sin perder el anterior (SQL 22 ejecutado)
*   **Fecha comprometida de pago, en un solo lugar** (`vistaCliente.fechaPagoComprometida`, `{ fecha, segun }`): firma + plazo; si no hay firma, **aceptación + plazo** (nuevo); si no hay plazo, la fecha de pago cargada. La usan Cobros pendientes, Flujo de caja, el portal PAS, la vista del cliente, la próxima acción sugerida y el resumen de las 9 (la función `notificar` también; redesplegada el 26/09 con el código del repo).
*   **Incumplimientos de pago** (Análisis → Compañías, `analisis.incumplimientos`): por caso con fecha comprometida, "a término" (pagó ese día o antes), "tarde" (pagó después; el pago es `fecha_cobro`, el tilde "Indemnización pagada") o "impago" (pasó la fecha y no pagó; entra al día siguiente). Columna **"Paga a término"** por compañía (% sobre los pagos cerrados, con la cantidad de incumplimientos) y sección **"Incumplimientos de pago"**: resumen (a término, tarde, atraso típico, vencidos sin pagar) y tabla de los atrasados e impagos (tocar abre la ficha). Los "Cobrado" viejos sin fecha de cobro no se evalúan.
*   **Ofrecimiento nuevo sin borrar el anterior:** si cambiás el ofrecimiento desde la ficha (campo ahora llamado "Último ofrecimiento") o desde "Ofrecido" en la fila de Casos, se suma al historial de ofertas (`ofertas.registrarCambioOfrecimiento`); si el caso no tenía historial, primero guarda el que ya tenía. No duplica lo que cargó la tarjeta de Ofertas.
*   **SQL 22** (`sql/2026-09-26_22_historial_ofertas_inicial.sql`, ✅ ejecutado el 26/09): pasa al historial el primer ofrecimiento (si era distinto) y el último de cada caso que todavía no tiene historial; el último queda "Aceptada" si el caso está en Esperando pago o Cobrado. Se puede volver a correr.


### 2026-09-26 — Resumen diario en el celular (función "notificar" redesplegada el 26/09)
*   **Resumen del día** (`supabase/functions/notificar/index.ts`, `resumenDelDia`): sale con la misma tarea diaria de las 9 hs (cron `agenda_de_manana`, `{"tipo":"agenda"}`), junto con el aviso de la agenda de mañana; no hace falta SQL nuevo. Cuenta: tareas vencidas y de hoy (próxima acción con plazo), pagos en "Esperando pago" cuya fecha estimada (firma + plazo, o fecha de pago) ya llegó, mediaciones y audiencias de los próximos 7 días, casos nuevos del portal sin abrir y comisiones por pagar a PAS. Si no hay nada: "Todo al día". Una vez por día (`pas_avisos`, clave `resumen:AAAA-MM-DD`). No incluye "reclamo quieto" (depende de los márgenes que calcula la app; se ve en Para hacer).
*   **Probarlo:** "Apariencia y backup" → notificaciones → **"Mandar el resumen de hoy"** (`{"tipo":"resumen"}`, solo administrador; manda aunque ya haya salido el del día).
*   **Deploy:** hay que redesplegar la función `notificar` en Supabase con el código nuevo (panel → Edge Functions → notificar, o `supabase functions deploy notificar`). Hasta entonces, el botón de prueba no hace nada y a las 9 solo llega la agenda.


### 2026-09-26 — Historial de ofertas y contacto en la compañía (SQL 21 ejecutado)
*   **SQL 21** (`sql/2026-09-26_21_ofertas_y_contactos.sql`, ✅ ejecutado el 26/09): tablas `pas_ofertas` (cada ofrecimiento: fecha, monto, respuesta pendiente/rechazada/contraoferta/aceptada, contraoferta, nota), `pas_caso_contactos` (liquidador del caso: nombre, teléfono, mail, notas) y `pas_companias` (directorio: mail y teléfono de siniestros por compañía). **Solo administrador** (RLS `es_admin()`): el PAS y el cliente no las ven. Sin el SQL, las tarjetas avisan "falta correr el SQL 21".
*   **Ofertas** (ficha → Montos, `caso/HistorialOfertas.jsx`, `utils/ofertas.js`): lista con fecha, monto, % del reclamo, suba o baja contra la anterior, respuesta editable (con monto si es contraoferta) y nota. Cada oferta y respuesta queda en la bitácora. Mantiene los campos del caso (`camposDesdeOfertas`): `monto_ofrecimiento` = la última (la que ve el PAS); `primer_ofrecimiento` y `fecha_ofrecimiento` = la primera, solo si estaban vacíos; con una aceptada, `fecha_aceptacion` y `monto_acordado` si estaban vacíos (y el aviso de estado atrasado propone "Pasar a Esperando pago").
*   **Análisis → Compañías:** columna y KPI **"Suba 1ª → última"** (mediana; con historial usa las ofertas, sin historial el primer y último ofrecimiento del caso).
*   **Contacto en la compañía** (ficha → Resumen, `caso/ContactoCompania.jsx`): quién lleva el siniestro (nombre, teléfono con "Llamar", mail con "Escribir", notas) y, abajo, el mail y teléfono de siniestros de la compañía, que se comparten entre todos sus casos. Se guarda al salir de cada campo.
*   Las tres tablas nuevas entran en la copia de seguridad completa. `CampoMonto` ahora respeta un `onBlur` propio.


### 2026-09-25 — Tiempos exactos por estado y tablero de casos
*   **Tiempos exactos** (Análisis → Etapas): lee de la bitácora los "Pasó de X a Y" (`analisis.cambiosDeEstado`, de a 1000 filas en `TabAnalisis`). "Tiempo en el estado actual" usa la fecha exacta de entrada cuando está registrada (y dice cuántos casos lo tienen); si no, la aproximación de siempre. Tabla nueva **"Cuánto dura cada estado"** (`analisis.duracionPorEstado`): mediana de días entre que el caso entró a un estado y pasó al siguiente, solo con cambios registrados (se llena con el uso, desde el 25/09/2026).
*   **Tablero** (Casos → selector Tabla / Tablero, se recuerda en `localStorage.pas_casos_vista`; `casos/TableroCasos.jsx`): una columna por estado en curso (Cobrado y Desistido se cierran desde la ficha). Tarjeta: asegurado, compañía · patente, próxima acción con plazo. **Arrastrar** a otra columna cambia el estado con el mismo flujo que la ficha (fecha de la etapa, bitácora, próxima acción sugerida y aviso al cliente en Con ofrecimiento / Esperando pago); tocar abre la ficha. Usa la misma búsqueda que la tabla (`coincide` en `TabCasos`). En el celular no se arrastra: se usa para mirar y abrir casos.


### 2026-09-25 — Copia de seguridad completa semanal
*   **Copia completa** (`utils/copiaSeguridad.js`): baja todas las tablas de trabajo (`TABLAS_COPIA`: casos, acciones, agenda, subidas del cliente, márgenes, historial, derivadores, descartados, PAS manuales, pas_lista, usuarios del portal y contactos), de a 1000 filas, a un JSON `pastracker_copia_completa_AAAA-MM-DD.json` (formato `{ version: 2, tipo: "copia_completa", fecha, tablas }`). Quedan afuera a propósito: `pas_config` (claves de las notificaciones), `pas_admins`, suscripciones push, avisos e intentos de ingreso del cliente.
*   **Automática:** en la compu (pantalla de más de 900 px), la primera vez que se abre la app cada 7 días (`DIAS_ENTRE_COPIAS`) se descarga sola y avisa abajo a la derecha. La fecha de la última copia se guarda en el navegador (`pastracker_copia_completa_fecha`); si falla, se reintenta la próxima vez que se abre la app.
*   **Manual:** "Apariencia y backup" → "Copia de seguridad completa" (muestra la fecha de la última). El "Descargar / Restaurar backup" de antes sigue igual. La copia completa no se restaura desde la app: es para emergencias (se recarga en Supabase con ayuda).


### 2026-09-25 — Flujo de estados, prescripción y comisión pagada al PAS (SQL 20 ejecutado)
*   **Cambio de estado** (ficha y fila de Casos, `utils/flujoEstados.js`): completa sola la fecha de la etapa si está vacía (Reclamado → inicio del reclamo, Con ofrecimiento → ofrecimiento, En juicio → inicio del juicio, Esperando pago → aceptación), deja en la bitácora "Pasó de X a Y" (`storage.registrarAccion`; el PAS lo ve en Movimientos) y muestra `caso/SugerenciaEstado.jsx`.
*   **Próxima acción sugerida** al cambiar de estado, con plazo (se acepta con "Usar"): Doc. pendiente → pedir documentación (3 d); Iniciado → presentar el reclamo (3 d); Reclamado → controlar respuesta y reiterar (margen de la compañía); Con ofrecimiento → hablarlo con el cliente (3 d); En mediación → prepararla (7 d); En juicio → seguimiento (30 d); Esperando pago → controlar el pago (fecha estimada o 30 d).
*   **Aviso al cliente** solo al pasar a Con ofrecimiento o Esperando pago: se abre "Avisar por WhatsApp" con la plantilla de la etapa (`AvisarWhatsApp` acepta `abiertoInicial`).
*   **Prescripción** (`flujoEstados.prescripcion`): `PRESCRIPCION_ANIOS = 3` desde la fecha del siniestro, aviso `PRESCRIPCION_AVISO_DIAS = 90` antes. No aplica en juicio, esperando pago, cobrado ni desistido. Tarea en Para hacer ("Prescripción") y aviso rojo en el Resumen de la ficha.
*   **Comisión pagada al PAS:** columna `fecha_pago_comision` (SQL 20). Tercer tilde en Pagos ("Comisión pagada al PAS", con fecha). `metricas.comisionPagada` / `comisionPorPagar` (la debés cuando ya cobraste tus honorarios). Para hacer suma "Comisión PAS · Pagarle la comisión por …". Análisis → "Comisiones pagadas a PAS" cuenta solo las pagadas (`kpis.comisionesPorPagar` aparte). Portal PAS: "Tu comisión cobrada" = las pagadas, "Por pagarte: $X" y, en el detalle del caso, "Pagada el dd/mm" o "Pendiente".
*   **SQL 20** (`sql/2026-09-25_20_comision_pas.sql`, ✅ ejecutado el 25/09): agrega la columna y marca como pagadas las comisiones de los casos con honorarios ya cobrados (confirmado por el usuario).
*   **Idea 6 descartada** (25/09): responder a la compañía en el mismo hilo desde la app. El usuario va a usar plantillas como firmas de Gmail.


### 2026-09-25 — Vista del cliente más prolija; avisos en la ficha (SQL 19 ejecutado)
*   **Mensaje del estudio siempre presente:** si no escribiste uno, el cliente ve el texto automático de la etapa (sin fecha, firmado por el estudio) y la línea de tiempo muestra la descripción corta del paso (no se repite el texto). Los textos viven en `utils/vistaCliente.js` (`textoEtapaCliente`), compartidos con la ficha.
*   **Fecha estimada de pago:** firma + plazo del convenio (o la fecha de pago cargada), en el texto y en el paso "Pago", con la leyenda "Si pasada esa fecha no recibiste el pago, avisanos por WhatsApp así lo reclamamos".
*   **Cobrado:** "¡Listo! Cobraste $X el dd/mm" y la fecha debajo del monto.
*   **Se quitó "Último movimiento"** (si pasaban semanas sin novedad visible, generaba reclamos).
*   **Documentación:** la lista de faltantes y el contador solo en Doc. pendiente / Iniciado, con "Compartí toda la documentación necesaria. Nos falta: …". Después: "¿Tenés documentación nueva del siniestro? Compartila acá." (sin lista ni "necesario").
*   **Mediación / audiencia:** además de día y hora, el lugar y un botón "Entrar a la mediación" con el link, y "Te confirmamos por WhatsApp si tenés que participar y qué necesitás".
*   **Horario de atención** junto al botón de WhatsApp: constante `HORARIO_ATENCION` en `portal/PortalCliente.jsx`: "de lunes a viernes de 9 a 18" (vacía = no se muestra).
*   **Ficha y fila de Casos (estudio):** etiqueta "Lo leen el cliente y el PAS" en el mensaje; si está vacío, debajo se ve el texto automático que le llega al cliente. **Aviso de estado atrasado** (`caso/AvisoEstadoCliente.jsx`, `vistaCliente.estadoSugerido`): si el caso tiene fecha de inicio de reclamo, ofrecimiento, juicio o acuerdo pero su estado es anterior, avisa que el cliente lo ve atrasado y ofrece "Pasar a …" con un toque.
*   **SQL 19** (`sql/2026-09-25_19_vista_cliente.sql`, ✅ ejecutado el 25/09): `consultar_caso_cliente` suma `fecha_firma`, `plazo_pago` y `fecha_cobro`; `extras_cliente` suma `link` y `lugar` del evento.


### 2026-09-25 — Portal PAS: "qué sigue" y seguimiento para el cliente; alta de caso con patente, DNI y teléfono
*   **Tarjeta del caso (portal PAS):** debajo de la barra de avance, una línea con lo que sigue: *Reclamado* → "Reclamado hace N días · {compañía} suele responder en unos X días" (X = promedio reclamo → ofrecimiento de esa compañía, con `metricas.plazosRespuesta` sobre los datos de `plazos_companias`); *Con ofrecimiento* → "Ofrecieron $X"; *Esperando pago* → "Pago estimado dd/mm · en N días" (firma + plazo, o fecha de pago).
*   **"Pasale el seguimiento al cliente"** (portal PAS): abre WhatsApp al teléfono del asegurado (o a elegir contacto si no hay) con el link de su vista y cómo entrar. Solo aparece en casos en curso con patente y DNI cargados (los necesita la vista del cliente).
*   **Derivar caso (portal):** campo DNI del asegurado, opcional (sirve para el escrito y para el seguimiento del cliente).
*   **Nuevo caso (Clientes, estudio):** campos Patente, DNI y Teléfono del asegurado en el alta (antes solo se podían cargar abriendo la ficha).


### 2026-09-25 — Portal PAS: reclamo para firmar; próximos cobros más alto; teléfono en el mail
*   **Generar escrito desde el portal PAS:** en cada caso en curso, botón "Generar escrito" que abre **el mismo modal y el mismo escrito** que el botón de la ficha del caso (`caso/ModalGenerarEscrito.jsx` + `utils/generarEscrito.js`): pide el DNI (si el caso lo tiene, ya viene cargado) y la documentación adicional, y descarga el PDF. Así el PAS lo imprime y lo firman en el momento. (Se descartó un modal propio del portal que había salido en el PR #48.)
*   **El escrito tiene abajo tres espacios en blanco: Firma, Aclaración y DNI** (para todos: estudio y portal).
*   **Próximos cobros** (columna izquierda del portal): la lista usa el alto disponible de la pantalla (antes, 240 px fijos).
*   **Mail de presentación:** firma "Abogado · 11 3313-3259".


### 2026-09-25 — Mail de presentación a PAS sin teléfono; estadísticas de Clientes pasan a Análisis
*   **Mail de presentación** (Contactos → Sin teléfono): botón **Mail** en las filas sin teléfono y con mail. Abre el redactor de Gmail (en el celular, la app de mail) con asunto y texto listos y el primer nombre del PAS, y lo registra como contacto con resultado `mail_enviado` (sale de Sin contactar; en Contactados se ve "mail enviado hace X d"). Tope de **30 por día** (`MAILS_POR_DIA`) para cuidar la cuenta de Gmail: arriba de la lista se ve "Mails de presentación hoy: N de 30" y al llegar al tope el botón se desactiva. Texto en `utils/mensajes.js` (`MAIL_PRESENTACION`, `linkMailPresentacion`); registro en `App.handleMailEnviado`.
*   **Clientes, solo lo del día a día:** columnas PAS · En curso · Casos · Ritmo (con Dormido). Al desplegar: contacto, portal, resumen del mes, nuevo caso, desde cuándo es cliente, compañías y aviso de dormido. Sale la grilla de números (éxito, desistidos, honorarios, hasta cobrar, cobro promedio, tendencia).
*   **Análisis → PAS** suma **Ritmo** (con Dormido) y **Últ. 6 meses** (casos derivados vs. los 6 anteriores). Con eso, todas las estadísticas por PAS quedan en un solo lugar.


### 2026-09-25 — Clientes absorbe Portal, Casos sin columna PAS, Contactos más rápido
*   **Portal dentro de Clientes:** se borra la pestaña Portal (`TabPortalUsuarios.jsx`). En Clientes: botón "Link del portal" (copia la dirección), marca verde "portal" junto al nombre de los PAS con acceso y, en la fila desplegada, "Dar acceso al portal" (mail + contraseña inicial, mismo alta que antes con un cliente de Supabase aparte) o "Con acceso al portal · Quitar". `clientes/AccesoPortal.jsx` (`usePortalUsers`, `urlPortal`). Ahora también se puede dar acceso a un PAS manual.
*   **Casos:** sin la columna PAS; el PAS (y su teléfono) aparece al desplegar el caso (`casos/FilaExpandida.jsx`). La búsqueda por PAS sigue funcionando.
*   **Contactos:** botón **Registrar** directo en cada fila (sin desplegar). Se quita el filtro "Derivadores" (eso está en Clientes). Sin contactar ordena por teléfono **alfanumérico** (1, 2, 3…), los vacíos al final.
*   **Menú:** Hoy · Casos · Contactos · Clientes · Análisis.


### 2026-09-25 — Hoy en dos columnas, gráficos a Análisis, Contactos, márgenes de reclamo quieto por datos
*   **Hoy:** quedan KPIs y dos columnas parejas: **Para hacer** a la izquierda, **Cobros pendientes + Agenda** a la derecha. "Casos por etapa" y "Honorarios por mes" se mudaron a Análisis.
*   **Análisis → Resumen:** "Casos por etapa" (`analisis/CasosPorEtapa.jsx`) reemplaza a "Casos por estado" (el detalle por estado sigue en los chips de Casos). KPI renombrado a "Mis honorarios cobrados · histórico" (**neto**, ya descontada la comisión).
*   **Análisis → Flujo de caja:** arriba, "Honorarios cobrados por mes" (`analisis/HonorariosPorMes.jsx`, tocando un mes se ven sus casos).
*   **Números corregidos** (`metricas.kpis`): "Comisiones pagadas a PAS" suma solo los casos con honorarios cobrados (antes sumaba también las comisiones por pagar). El histórico cuenta también los casos viejos en "Cobrado" sin fecha de cobro de honorarios. "Por cobrar" (Hoy) usa el mismo criterio que Cobros pendientes y Flujo de caja (con honorarios, sin cobrar, no desistido): antes incluía casos viejos ya cobrados sin fecha.
*   **Cobros pendientes → "Asegurado":** si "Lo que cobró el asegurado" está vacío, muestra lo acordado o el ofrecimiento (antes quedaba en $0 aunque el caso tuviera monto; ej. Gallardo Gerardo).
*   **Prospección → "Contactos"** (solo el nombre visible). Sin contactar se ordena por defecto por **teléfono de mayor a menor** (los sin teléfono al final); el chip Teléfono va primero.
*   **Reclamo quieto, margen por compañía con tus datos:** si una compañía no tiene margen propio, usa el día en que ya respondió el **75%** de sus reclamos (inicio del reclamo → ofrecimiento), con **3 casos o más**, nunca menos que el general ni más de **60 días**. Sin datos suficientes, el general (14). Los márgenes que cargues a mano siguen mandando, y se editan igual que antes. `metricas.plazosRespuesta` (ahora con `sugerido`), `metricas.margenesSugeridos`, `margenes.margenPara(margenes, cia, sugeridos)`.


### 2026-09-25 — Análisis: estadísticas para decidir (compañías, PAS, etapas, flujo de caja)
*   **Pestaña Análisis con chips** (mismo estilo que Prospección; la última elegida se recuerda en `localStorage.pas_analisis_vista`): **Resumen** (lo que ya estaba: KPIs históricos, casos por estado, cobros pendientes) · **Compañías** · **PAS** · **Etapas** · **Flujo de caja**.
*   **Compañías** (`analisis/AnalisisCompanias.jsx`): por compañía, reclamo a oferta, acuerdo a pago de indemnización (`fecha_cobro`), acuerdo a pago de honorarios (`fecha_cobro_honorarios`), factura a cobro, % ofrecido y % cobrado sobre lo reclamado, y cuántos casos van a mediación y a juicio. Arriba, los mismos números para toda la cartera. Filtro "Con al menos N casos". Abajo quedó "Reclamo quieto: margen por compañía".
*   **PAS** (`analisis/AnalisisPas.jsx`): casos, en curso, % cobrados (sobre cerrados), % desistidos (sobre el total, igual que Clientes), neto por caso, neto total y días de derivación a cobro. Usa `estadisticasPas` para que los números coincidan con Clientes. Tiene buscador.
*   **Etapas** (`analisis/AnalisisEtapas.jsx`): embudo Derivado → Reclamado → Ofrecimiento → Acuerdo → Indemnización cobrada → Honorarios cobrados, con el % que pasa y la mediana de días entre etapas; en qué etapa quedaron los desistidos; tiempo en el estado actual por estado (con "sin fecha"); y los 10 casos más demorados, que se abren con un clic.
*   **Flujo de caja** (`analisis/AnalisisCaja.jsx`): honorarios netos sin cobrar (`tieneHonorarios` && !`honorariosCobrados`), por tramo: Vencido / 0–30 / 31–60 / 61–90 / +90 / Sin fecha, con acumulados a 30, 60 y 90 días. La fecha estimada sale de firma + plazo, si no fecha de pago, si no factura + 30 días. Tocando un tramo se filtra el detalle; tocando un caso se abre la ficha.
*   **Cálculos** en `utils/analisis.js` (funciones puras). Los plazos son **medianas** y se muestran con la cantidad de casos que tienen las dos fechas ("32 d · 7"). Se descartan diferencias negativas o de más de 5 años. "Acuerdo" = `fecha_aceptacion` o, si falta, `fecha_firma`.
*   **Limitación:** no se guarda el historial de cambios de estado, así que el "tiempo en el estado actual" se aproxima con la fecha del expediente que corresponde a cada estado (`ENTRADA_ESTADO`). Si hace falta exactitud, habría que registrar cada cambio de estado con su fecha.
*   **Componentes:** `analisis/TablaAnalisis.jsx` (tabla ordenable con el estilo de Clientes, `ConMuestra`, `Barrita`, `Nota`). La tabla de compañías reemplaza en Análisis al selector "Plazos por compañía" (`GraficoCompanias.jsx` sigue en el portal PAS). **Borrado** `dashboard/RankingPASCard.jsx`: lo reemplaza la vista PAS. En Hoy, el enlace ahora dice "Compañías, PAS, etapas y flujo de caja → Análisis".
*   `Context-viejo.md` (raíz): copia del contexto de antes del rediseño, guardada por si sirve. No usarlo como referencia.
*   **Mensaje de WhatsApp para contactar PAS** (`formatters.waLink`): vuelve a la versión más nueva del usuario, que estaba solo en su PC: "…cuando un asegurado tuyo choca contra un tercero, ¿el reclamo lo maneja el cliente por su cuenta, le das una mano vos o se lo derivás a algún abogado?" (sin la mención al padrón de la SSN). Reemplaza al del 24/09.


### 2026-09-25 — Indemnización y honorarios se tildan por separado
*   **Por qué:** cada compañía paga la indemnización y los honorarios cuando quiere; antes los honorarios solo contaban como cobrados si el caso estaba en "Cobrado".
*   **Ficha** (`caso/SeccionPagos.jsx`): dos tildes con su fecha, "Indemnización pagada al asegurado" (`fecha_cobro`) y "Mis honorarios cobrados" (`fecha_cobro_honorarios` + `estado_honorarios = COBRADO`). Aparece en Resumen (en "Números del caso", cuando el caso está esperando pago o ya hay algo pagado) y arriba de todo en "Montos y honorarios". Con los dos tildados el caso pasa solo a **Cobrado**; si destildás uno de un caso cobrado, vuelve a **Esperando pago** (y a lo que sigue pagado le pone fecha si no tenía). En Fechas, "Cobro" pasó a llamarse "Indemnización pagada".
*   **Cálculos** (`metricas.js`): `indemnizacionPagada`, `honorariosCobrados`, `tieneHonorarios`, `textoFalta`. Los honorarios cuentan por su fecha de cobro aunque el caso no esté en "Cobrado" (gráfico mensual, año, KPIs). "Cobros pendientes" (Hoy y Análisis) incluye los casos con un solo pago hecho, dice qué falta ("Falta: indemnización" / "Falta: honorarios") y suma solo lo pendiente. Los casos viejos en "Cobrado" cuentan como pagados del todo.


### 2026-09-25 — Vista del cliente: pestañas por reclamo, dos columnas en PC y documentación desplegable
*   **Varios reclamos con la misma patente** (ej.: mismo choque reclamado a dos compañías): arriba aparecen **pestañas** "Reclamo ante {compañía}" y se ve uno por vez (antes iban uno abajo del otro).
*   **En PC** (≥ 900 px) cada reclamo usa dos columnas: a la izquierda el avance y la próxima mediación; a la derecha el mensaje del estudio, la documentación y los montos (clase `.caso-cliente` en `index.css`). En el celular sigue todo en una columna.
*   **"Mandanos tu documentación" es desplegable** y arranca cerrado: muestra qué falta de lo necesario (o "✓ Ya tenemos lo necesario") y cuántos de los 8 ya están; con "Ver" se abre la lista para subir.


### 2026-09-25 — Arreglo: "new row violates row-level security policy" al guardar un caso
*   **Causa:** el estudio y el portal usaban la misma sesión guardada en el navegador. Al entrar al portal con un PAS (por ejemplo para probar una derivación), esa sesión reemplazaba la del administrador y el estudio seguía funcionando "como el PAS": la base rechazaba los guardados. (No tenía que ver con agregar la compañía Antártida: las compañías nuevas se guardan solo en el navegador.)
*   **Arreglo:** `supabase.js` usa otra clave de sesión para `/portal` (`pas-portal-auth`), así las dos sesiones conviven. `LoginGate` vuelve a verificar que sea administrador cuando cambia la sesión y, si la guardada no lo es, pide entrar de nuevo con un mensaje claro. El error de guardado ("row-level security") ahora explica qué hacer. Consecuencia: los PAS tienen que volver a iniciar sesión en el portal una vez.


### 2026-09-24 — Notificaciones push y fechas reales (pendientes de configurar/correr)
*   **Notificaciones** (Web Push, llegan con la app cerrada; en iPhone solo con la app instalada, iOS 16.4+):
    *   **Qué avisa:** caso nuevo derivado desde el portal · documentación que subió un cliente (uno por caso cada 30 min) · mediaciones/audiencias/eventos de **mañana** (cron diario 9:00 hs Argentina). Al tocarla abre la app.
    *   **Función** `supabase/functions/notificar/index.ts` (Deno, `npm:web-push`): la llaman 2 webhooks de base de datos (`pas_casos` INSERT, `pas_subidas_cliente` UPDATE), el cron (`{"tipo":"agenda"}`) y la app (`{"tipo":"prueba"}`, solo admin). Verifica cada evento contra la base (origen portal, recién creado, etc.) y registra lo enviado en `pas_avisos` para no repetir. Borra los dispositivos que ya no existen (404/410).
    *   **Sin secretos que cargar:** la función genera su par de claves VAPID la primera vez y lo guarda en `pas_config` (RLS sin políticas: solo la función la lee). La app pide la clave pública con `{"tipo":"clave"}` al activar un dispositivo.
    *   **App:** `utils/push.js` (`useNotificaciones`: activar, desactivar, probar) y la sección "Notificaciones en este dispositivo" en **Apariencia y backup**. `public/sw.js` muestra la notificación (`push`) y abre/enfoca la app (`notificationclick`).
    *   **SQL 17** (`sql/2026-09-24_17_notificaciones.sql`): `pas_push_suscripciones` (RLS admin), `pas_avisos` y `pas_config`.
    *   Probado: la función corriendo en Deno contra el mock y un servicio de push falso que descifra el mensaje (caso nuevo, repetido, caso no-portal, subida, subida repetida, agenda de mañana, prueba sin login = 401). El cartel en sí no se puede ver en Chromium sin pantalla.
*   **Fechas reales** (`sql/2026-09-24_16_fechas_reales.sql`, ✅ ejecutado: 36/86/50/92/50 fechas de casos y 845 del historial convertidas, ninguna falló): convierte a `date` las 5 fechas de texto de `pas_casos` y `pas_historial.fecha`, con copia en `backup_fechas`. Entiende AAAA-MM-DD (con o sin hora) y D/M/AAAA. La app ya escribe AAAA-MM-DD o vacío; `insertHistorialEntry` ahora manda `null` en vez de "".


### 2026-09-24 — "PAS dormido" sale de "Para hacer"
*   A pedido del usuario, **"Para hacer" muestra solo tareas de casos** (próximas acciones, reclamos quietos, honorarios). El ritmo de cada PAS no es una tarea: se consulta en **Clientes**, columna "Ritmo" ("cada X d · hace Y d", con la etiqueta "Dormido" si pasó el doble de su ritmo), y en el detalle del PAS. Se borró `pasDormidos` y el botón "Escribirle" de Para hacer.


### 2026-09-24 — Pie de los PDF más simple
*   A pedido del usuario, el pie queda solo con **línea dorada, monograma y "ATG Lex Solutions"** (sin abogado, matrícula, teléfono ni número de página). El encabezado de mail con matrícula y teléfono queda como está (aprobado por el usuario, no tocar).


### 2026-09-24 — PDF: el logo pasa al pie de página
*   A pedido del usuario, el membrete de arriba se reemplazó por un **pie en todas las hojas** (`pdfMembrete.dibujarPie`): línea dorada, monograma, "ATG Lex Solutions" y en chico "Dr. Alexis Torres Gaveglio · T°142 F°636 CPACF · L°IV F°20 CAMGR · +54 9 11 3313-3259". El resumen del caso suma a la derecha "asegurado · Pág. n/N". Arriba queda solo el título. Los cortes de página del resumen se corrieron para no pisar el pie.


### 2026-09-24 — Logo en los PDF y encabezado para los mails
*   **PDF** (`utils/pdfMembrete.js`): membrete con el monograma dibujado en vector (mismos polígonos que `ui/Logo.jsx`), "ATG Lex Solutions", "Dr. Alexis Torres Gaveglio · Abogado" y una línea dorada. Lo usan el escrito de reclamo (`generarEscrito`) y el resumen del caso (`exportarCasoPDF`, cuyo pie ahora dice "ATG Lex Solutions" en vez de "PAS Tracker").
*   **Mails:** `public/mail/encabezado.png` (1200×300, se muestra a 600 px; con matrícula T°142 F°636 CPACF · L°IV F°20 CAMGR y teléfono +54 9 11 3313-3259) queda publicado en `https://pas-tracker20.vercel.app/mail/encabezado.png` para pegarlo arriba de las plantillas de EmailJS (derivaciones y documentación del cliente).


### 2026-09-24 — Identidad visual: logo, íconos, vista previa del link e ilustraciones
*   **Logo:** de las propuestas de Gemini se eligió el **ATG macizo**. Se redibujó en vector midiendo la imagen (el SVG que armó Gemini eran rectángulos encimados y no se leía ATG). `ui/Logo.jsx` (`MONOGRAMA_PATH`, viewBox 594×400) toma el color del acento. Reemplaza los cuadraditos "PT"/"ATG" en la barra lateral, el ingreso al estudio, el ingreso y la cabecera del portal, y la cabecera del cliente.
*   **Íconos de la app** (`public/icons/`): monograma dorado `#C9A13A` sobre azul noche `#10151F`; los manifiestos usan el azul noche como color de tema y de fondo al abrir. La pantalla sin conexión también lleva el ícono.
*   **Vista previa al compartir el link** (WhatsApp, etc.): `public/og.jpg` (la imagen "Seguí tu reclamo" de Gemini) + etiquetas Open Graph en `index.html`. Hay una sola para todo el sitio.
*   **Ilustraciones** (`ui/Ilustracion.jsx`, redibujadas en el estilo de los íconos porque las de Gemini traían el cuadriculado dibujado y no se veían en modo oscuro): auto en el ingreso del cliente, celular con documento en "Mandanos tu documentación", taza y tilde en "Para hacer" vacío, carpeta en el portal sin casos y en Clientes sin PAS.
*   Ingreso del portal: el rótulo sobre el título dice "ATG Lex Solutions".


### 2026-09-24 — Nuevo mensaje de WhatsApp para PAS
*   `formatters.waLink`: "Hola {nombre}, cómo estás? Soy Alexis Torres Gaveglio, abogado (saqué tu número del padrón de la SSN). Trabajo con productores gestionando los reclamos de terceros de sus clientes. / Te hago una consulta rápida: cuando un asegurado tuyo choca, ¿el reclamo lo maneja el cliente por su cuenta, le das una mano vos, o lo derivás?"


### 2026-09-24 — App instalable en PC y Android (PWA)
*   **Instalar:** Chrome/Edge ofrecen "Instalar" (ícono en la barra de direcciones o menú ⋮ → "Instalar app"). Además hay un botón **"Instalar app"** que aparece solo cuando el navegador lo permite: en el estudio dentro de **Apariencia y backup**, en el portal como ícono en la cabecera y en la vista del cliente debajo del botón de WhatsApp.
*   **Tres apps separadas:** "ATG Lex" (estudio; antes "PAS Tracker"), "Portal PAS" (abre en `/portal`) y "Mi reclamo" (abre en la vista del cliente). El título de la pestaña cambia según cuál sea.
*   **Cliente:** la patente queda recordada en su celular (el DNI no), así la app instalada la trae completa.
*   **Sin conexión:** pantalla "Sin conexión" con "Reintentar". Las actualizaciones siguen llegando solas.
*   Probado con Chromium: las tres pasan el control de instalación de Chrome sin errores, el service worker se registra y la pantalla sin conexión funciona.


### 2026-09-24 — Margen por compañía, plantilla de mail del cliente (preparada) y limpieza de código (SQL 14 pendiente)
*   **Reclamo quieto:** ahora avisa a los **14 días** sin respuesta (antes: el promedio de la compañía o 30). En **Análisis → "Reclamo quieto: margen por compañía"** cambiás el general o ponés uno propio por compañía (se guarda al salir del campo). Muestra de referencia cuánto suele tardar cada compañía en ofrecer. `utils/margenes.js` (`useMargenes`, `margenPara`), `components/MargenCompanias.jsx`; `metricas.reclamosQuietos` recibe los márgenes. Sin el SQL 14 usa 14 días para todas.
*   **Mail de documentación del cliente:** plantilla propia `template_beake0i` (o la de `VITE_EMAILJS_TEMPLATE_CLIENTE_ID`), con las variables `asegurados`, `patentes`, `cantidad`, `documentos`, `link_app`.
*   **Código sin uso:** se quitaron los recordatorios de contactos (`pas_recordatorios`, también del backup JSON) y `recordatorio`/`notas_log` del guardado del caso. En el portal la lista se llama `movimientos` y sale solo de `acciones`.
*   **SQL:** `sql/2026-09-24_14_margen_companias.sql` (✅ ejecutado el 24/09). `sql/2026-09-24_15_limpieza_tablas.sql` (✅ ejecutado el 24/09; quedan 14 tablas).


### 2026-09-24 — Mejoras: "Ya lo tenemos", próxima mediación en portal y cliente, ID de PAS manual, admin sin mail (SQL 13 pendiente de ejecutar)
*   **Cliente** (`PortalCliente.jsx`): los documentos que tildaste en el checklist del caso aparecen como "✓ Ya lo tenemos" (se puede agregar más igual). Si hay una **mediación o audiencia** agendada, la ve con día y hora ("te confirmamos los detalles por WhatsApp"; no ve link ni lugar). Todo sale de la función nueva `extras_cliente` (`utils/subidasCliente.extrasCliente`); sin el SQL 13 sigue funcionando como antes.
*   **Portal PAS** (`PortalHome` → `PortalCasoCard`): cada tarjeta muestra la próxima mediación/audiencia del caso. El PAS solo **lee** la agenda de sus propios casos (política `pas_ve_eventos`).
*   **Admin en el portal:** `PortalHome` decide "ver todos los casos" con `es_admin()` en vez del mail escrito en el código.
*   **PAS manual:** el ID nuevo se genera al guardar y se descarta si ya lo usa otro PAS (el guardado pisa por ID).
*   **SQL:** `sql/2026-09-24_13_extras_cliente_y_portal.sql` (función `extras_cliente` + política de lectura de `pas_eventos` para el PAS). Se puede correr más de una vez.
*   **Limpieza** (mismo PR): borrado del código sin uso listado en "Pendientes".


### 2026-09-22 — Rama `claude/kind-carson-68fvrx`
*   **Variables de entorno:** `src/supabase.js` y `src/utils/portalStorageUtils.js` leen credenciales de `import.meta.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY`). Plantilla en `.env.example`. Hay que cargarlas en `.env` local **y** en Vercel antes de deployar.
*   **Unificación de columnas:** todo el frontend lee/escribe solo `patente` y `compania_aseguradora`. Se eliminaron los parches `c.compania || c.compania_aseguradora` y la sincronización manual `patente`↔`dominio` (CasoUnificado, SeccionInfo, NuevoCasoModal, PortalCliente, PortalHome, GraficoCompanias, TabCasos, dashboard, PDFs, storage.js).
*   **SQL en `sql/`:** `2026-09-22_01_backup.sql` (copia todas las tablas al esquema `backup_20260922`) y `2026-09-22_02_unificar_columnas.sql` (copia `dominio`→`patente`, `compania`→`compania_aseguradora` + trigger puente). **Orden de deploy: backup → migración SQL → recién ahí publicar el código.**
    *   ✅ **Ejecutado en producción el 2026-09-22:** backup verificado (pas_casos 95, acciones 664, pas_contactos 51048, pas_historial 828, pas_manuales 2), diagnóstico sin conflictos, migración con 0 filas pendientes y trigger puente activo. Las tablas del esquema `backup_20260922` tienen RLS activado.
    *   ✅ **Variables de entorno cargadas en Vercel** (proyecto `pas-tracker2.0`, conectado a `Aletorresok/pas-tracker`) para Production y Preview.
    *   ✅ **Publicado en producción** vía PR #1 (https://github.com/Aletorresok/pas-tracker/pull/1). Uso real: la app se usa solo desde Chrome (Vercel, `pas-tracker20.vercel.app`); no se corre localmente, así que no hace falta `.env` en la PC.
*   **Limpieza del repo:** se sacaron `dist-electron/` y `dist-electron.zip` del control de versiones (quedan en `.gitignore`).


### 2026-09-24 — Estado al cierre de la sesión
*   **Todo publicado** (PR #7 a #20) y **todos los SQL ejecutados** (01 a 12).
*   **Para probar en uso real:** (1) subida del cliente de punta a punta: foto desde el celular → mail único → Hoy "Documentación recibida" → guardar en la **carpeta vinculada** (esto último no se pudo probar en el entorno de prueba); (2) derivar un caso desde el portal con un PAS de prueba y ver que aparezca en "Nuevos del portal" sin recargar; (3) un evento de agenda con "Google Calendar".
*   **Ideas que quedaron sin hacer:** que el cliente vea en su vista lo que ya tildaste como recibido; margen de "reclamo quieto" ajustable por compañía; plantilla de EmailJS aparte para las subidas del cliente (asunto propio); F10 (carga desde la denuncia con IA) descartada por costo.
*   **Deuda técnica** (ver ⚠ en `schema.sql`): fechas guardadas como texto en `pas_casos`/`pas_historial`; `pas_contactos.id` texto vs `pas_id` integer; tablas sin uso (`aseguradoras`, `casos`, `gestiones_judiciales`); código que usa el bucket `casos` inexistente (`utils/carpeta.js`, `categorizarArchivo.js`, pestaña Documentos "Actualizar archivos"); `notas_log`/`recordatorio` sin uso.


### 2026-09-24 — Checklist de documentación manual (✅ publicada, PR #20; SQL 12 ejecutado el 24/09)
*   **Pedido del usuario:** el checklist de documentación es **manual**: solo el abogado, desde la ficha del caso, tilda qué documentación ya tiene (antes contaba archivos del bucket `casos`, que no existe, y siempre decía que faltaba todo).
*   **SQL `2026-09-24_12_checklist_manual.sql`:** columna `pas_casos.documentacion jsonb` (tipo → fecha en que se tildó, ej. `{"DNI": "2026-09-24"}`).
*   Ficha → **Documentos**: casillas para DNI, Licencia, Cédula, Fotos, Escrito, Denuncia, Certificado de cobertura, Presupuesto, Info del tercero; al tildar muestra "Lo tengo · fecha"; se guarda solo (autoguardado de la ficha). "Faltan para el reclamo" se calcula con los necesarios sin tildar (DNI, Denuncia, Certificado, Presupuesto, marcados con *). Si la columna no existe todavía, la ficha no la manda al guardar y el checklist avisa que falta el SQL.
*   No se tilda nada automáticamente (ni al guardar lo que manda el cliente).


### 2026-09-24 — Etapa 15: El cliente sube su documentación (✅ publicada, PR #17 + #18 + #19; SQL 11 ejecutado el 24/09)
*   **Idea:** Supabase como **buzón de paso**. El cliente sube desde su vista; el estudio lo guarda en la carpeta local del caso y se **borra de la nube** (el usuario no quiere pagar espacio).
*   **SQL `2026-09-24_11_subidas_cliente.sql`:** bucket **privado `recepcion`** (15 MB por archivo, solo JPG/PNG/WEBP/HEIC/PDF); tabla **`pas_subidas_cliente`** (caso, tipo, nombre original, ruta, estado autorizada → subida → guardada, vence a los 15 min) con RLS de administrador; funciones `cliente_es_dueno` (interna), **`autorizar_subida_cliente`** (valida patente + DNI del caso, tipo permitido, máx. 40 por caso por día; devuelve la ruta), `subida_autorizada` (usada por la política de Storage: el anónimo solo puede subir a una ruta autorizada y vigente), `confirmar_subida_cliente` y `documentos_enviados_cliente`.
*   **Vista del cliente** (`PortalCliente` → "Mandanos tu documentación", solo casos en curso): DNI, cédula, licencia, denuncia, certificado de cobertura, fotos, presupuesto, otro (los "necesarios" marcados). Botón **Subir** (cámara o PDF, varios a la vez); las fotos grandes se achican en el celular (máx. 2000 px, JPG) antes de subir. Muestra "✓ Enviado · fecha (n)" por tipo.
*   **Estudio:** en **Hoy**, tarjeta **"Documentación recibida"** (por caso, con los tipos) → "Guardar en el caso" abre la ficha en **Documentos**. En la ficha: aviso en Resumen, pestaña "Documentos · N nuevos" y bloque **"El cliente mandó N archivos"** con Ver, **Guardar** y **Guardar todo**: si la carpeta del caso está vinculada, se escribe ahí como `DNI_1.jpg`, `FOTOS_2.jpg`… (siguiente número libre) y la carpeta se relee; si no, se descarga. Después se borra de la nube y queda como "guardada". (`utils/subidasCliente.js`, `caso/RecepcionCliente.jsx`, `dashboard/RecepcionHoy.jsx`)
*   **Aviso por mail, uno por sesión** (pedido del usuario): lo que el cliente sube en una visita se junta y sale **un solo mail** (misma plantilla de EmailJS que las derivaciones, vía API con `keepalive`, `portalStorageUtils.notificarSubidaCliente`): "asegurado" = NOMBRE (DOCUMENTACIÓN DEL CLIENTE · N archivos), patente, compañía y la lista por tipo, sin links (la carpeta es privada), con el recordatorio de guardarlos desde Hoy. Sale con lo primero que pase: botón **"Listo, ya mandé todo"**, **Salir**, cerrar/abandonar la página (`pagehide`), **irse a otra app** (`visibilitychange`, salvo mientras está abierta la cámara o el selector de archivos) o **10 minutos** sin subir nada más (`PortalCliente.useAvisoDeSesion`). Si el cliente vuelve otro día, es otra sesión y otro mail. Si el mail falla, la subida igual queda.
*   No probado en el entorno de prueba: la escritura real en la carpeta vinculada (no hay selector de carpetas); sí se probó el camino de descarga.
*   Nota: el checklist de "Documentación para el reclamo" cuenta los archivos del bucket `casos` (que no existe), no los de la carpeta local; queda para revisar.


### 2026-09-24 — Etapa 14: Agenda (mediaciones, audiencias) + Google Calendar (✅ publicada, PR #16; SQL 10 ejecutado)
*   **SQL `2026-09-24_10_agenda.sql`** (correr antes de usarla): tabla nueva **`pas_eventos`** (caso_id → pas_casos con borrado en cascada, tipo, inicio con fecha y hora, duración, link, lugar, notas), con RLS de administrador.
*   **Ficha → Resumen → "Agenda"** (`caso/AgendaCaso.jsx`, columna derecha): agregar **Mediación / Audiencia / Vencimiento / Reunión / Otro** con fecha, hora, duración, **link** (Zoom/Meet/Teams), lugar o mediador y notas. Cada evento: **Unirse**, **Google Calendar**, Editar, Borrar (dos toques). Al agendar una mediación ofrece pasar el caso a "En mediación" (y completa `fecha_mediacion`). Queda un movimiento en la bitácora ("Se agendó mediación para el 24/9/2026 a las 10:00"). Los pasados quedan plegados.
*   **Hoy → "Agenda"** (`dashboard/AgendaHoy.jsx`, arriba a la derecha): eventos de los próximos 14 días de todos los casos ("Hoy 10:00" resaltado, "Mañana 10:00", "Lun 28 sep 09:30"), con Unirse y + Google Calendar; tocar abre el caso. Se actualiza sola al agendar/editar/borrar. Si la tabla no existe, la tarjeta no aparece.
*   **Google Calendar:** botón que abre Google Calendar con el evento completo (título "Mediación · ASEGURADO vs COMPAÑÍA", horario en zona Argentina, link, patente, siniestro, notas y lugar) para guardarlo con un toque; el aviso lo da Google con la notificación predeterminada de tu calendario. (`utils/agenda.js`)


### 2026-09-23 — Etapa 13: Estadísticas de PAS, PAS dormidos y resumen del mes (✅ publicada, PR #15)
*   **`utils/estadisticasPas.js`**: por PAS, a partir de sus casos: total / en curso / cobrados / desistidos, **% desistidos**, **% éxito** (cobrados sobre los ya cerrados), **ritmo** (mediana de días entre derivaciones, desde 3 casos), días desde el último caso, **días promedio hasta cobrar** (derivación → cobro), **cobro promedio del asegurado**, **tus honorarios** (neto) y **comisión pagada**, **compañías más frecuentes** (top 3), **tendencia** (casos de los últimos 6 meses vs los 6 anteriores), cliente desde.
*   **Clientes:** nuevas columnas **Desistidos (%)** y **Ritmo** ("cada 30 d · hace 5 d", con etiqueta **Dormido**), ordenables. En la fila desplegada, grilla con las estadísticas + "Cliente desde… · Compañías…".
*   **PAS dormido:** un PAS cliente con ritmo calculado que pasó **el doble de su ritmo (mínimo 45 días)** sin derivar. Aparece en **Para hacer** ("Te derivaba cada ~30 d · último caso hace 75 d") con botón **Escribirle** (WhatsApp con un mensaje para retomar contacto); tocarlo lleva a Clientes con ese PAS abierto.
*   **F7 · Resumen del mes** (`clientes/ResumenMensual.jsx`): botón en la fila desplegada del PAS. Elegís este mes o el anterior; arma el texto (casos nuevos, cobrados con su comisión, cómo va cada caso en curso, comisión cobrada en el año, agradecimiento), editable, con **Enviar por WhatsApp** y **Copiar**. El saludo usa `primerNombre` (segunda palabra del nombre del PAS).
*   Los links de WhatsApp de Clientes usan la misma normalización de teléfonos que el resto (54 9 …).


### 2026-09-23 — Etapa 12: Buscador rápido + reclamos quietos (✅ publicada, PR #14)
*   **F2 · Buscador** (`BuscadorGlobal.jsx`): **Ctrl/Cmd + K** desde cualquier pantalla, botón "Buscar" arriba del menú lateral y lupa flotante en celular (arriba a la derecha; los encabezados de las pestañas dejan lugar). Busca **casos** (asegurado, patente, DNI, n.º de siniestro sin importar espacios/puntos, compañía, PAS; activos primero, hasta 8) y **PAS** (nombre, mail, teléfono; primero los cargados en la app y los clientes, y desde 3 letras también los ~51 mil contactos de la base). Teclado ↑ ↓ Enter Esc. Caso → abre la ficha; PAS cliente → Clientes con ese PAS abierto; otro PAS → "Registrar contacto". En celular ocupa toda la pantalla.
*   **F3 · Reclamos quietos** (`metricas.plazosRespuesta` / `reclamosQuietos`): casos en estado **Reclamado** cuyo último reclamo (`fecha_ultimo_reclamo` → `fecha_reclamo` → `fecha_inicio_reclamo` → último movimiento) supera lo que **esa compañía suele tardar** en ofrecer (promedio inicio de reclamo → ofrecimiento, con al menos 2 casos; si no, 30 días; mínimo 10). Aparecen en **Para hacer** como "Reclamo quieto" (vencido desde el día en que se pasó del promedio), salvo que el caso ya tenga una próxima acción con plazo vigente. Botón **Reiteré hoy**: agrega "Se reiteró el reclamo a X" en la bitácora y pone `fecha_ultimo_reclamo` y último movimiento = hoy (reinicia la cuenta).
*   El detalle de las tareas ahora puede ocupar hasta 3 líneas.
*   Pendiente posible: ajustar el margen por compañía a mano.


### 2026-09-23 — Etapa 11: Nuevos del portal + mensajes con un toque + nombres en los mails (✅ publicada, PR #13; SQL 09 ejecutado: 2 de 95 casos con teléfono)
*   **SQL `2026-09-23_09_bandeja_y_mensajes.sql`** (correr ANTES de publicar): columnas `origen` ('portal' | 'estudio'), `revisado_en` y `telefono_asegurado`; copia a `telefono_asegurado` el `tercero_contacto` de los casos sin tercero cargado.
*   **F5 · Bandeja "Nuevos del portal"** (`dashboard/NuevosPortal.jsx`, arriba de todo en Hoy): casos con `origen = 'portal'` y sin `revisado_en`, del más nuevo al más viejo, con "derivado hace N h". Botones: WhatsApp de primer contacto (si hay teléfono), **Ya lo contacté** (guarda `revisado_en` + `fecha_contacto_asegurado` = hoy) y **Abrir**. Abrir la ficha de un caso nuevo del portal (desde cualquier lado, `CasoOverlay`) lo marca revisado (`storage.marcarRevisado`). Solo aparece si hay alguno.
*   **Casos nuevos en vivo:** `App` escucha los INSERT de `pas_casos` (Realtime) y los suma a memoria sin recargar.
*   **Portal:** al derivar guarda `origen = 'portal'` y el teléfono en `telefono_asegurado` (antes `tercero_contacto`). La tarjeta del caso muestra "✓ El estudio tomó el caso el dd/mm" o "Recibido · el estudio todavía no lo abrió". Los casos creados desde Clientes quedan `origen = 'estudio'` y revisados.
*   **F1 · Avisar por WhatsApp** (`caso/AvisarWhatsApp.jsx` + `utils/mensajes.js`), en la fila desplegable de Casos y en Resumen de la ficha: al cliente (primer contacto, pedir documentación, reclamo presentado, llegó un ofrecimiento, acuerdo firmado, pago acreditado, link para seguir el caso) o al PAS (ya tomé el caso, novedad según el estado). Sugiere la plantilla según el estado; el texto se puede editar; abre `wa.me`. Opción "Usar también como mensaje del estudio" (guarda el cuerpo sin saludo ni firma en `mensaje_cliente`; se desactiva si editaste el texto). Si falta el teléfono del asegurado se carga ahí mismo (ofrece el `tercero_contacto` si parece un teléfono). Teléfonos normalizados a formato celular argentino (54 9 …, sin 0 ni 15).
*   Campo **Teléfono del asegurado** en Datos de la ficha.
*   **Nombres:** los asegurados se cargan como "APELLIDO NOMBRE"; el saludo de WhatsApp y el "Hola, …" de la vista del cliente usan la **segunda palabra** (`primerNombre`, con mayúscula inicial).
*   **Mails de derivación / documentación:** cada archivo aparece con su **nombre original** (`📎 DNI frente.jpg` + link) y se guarda en Storage con ese nombre (sin tildes ni símbolos); los que no se pudieron subir aparecen como "⚠️ No se pudo subir".


### 2026-09-23 — Propuesta de funcionalidades nuevas (en charla)
*   Propuesta visual: https://claude.ai/artifact/XLFaQMEZxqakvkrKsid99B (F1–F10).
*   **Elegidas por el usuario:** F1 Mensajes con un toque · F2 Buscador rápido · F3 Reclamos quietos por compañía · F4 El cliente sube su documentación (pensarla bien) · F5 Bandeja "Nuevos del portal" ("re necesario") · F7 Resumen del mes para cada PAS · F8 Agenda en el calendario (mediaciones y fechas importantes: "clave") · F9 PAS dormidos + **estadísticas por PAS** (cada cuánto deriva, % desistidos, etc.) · F10 Carga desde la denuncia con IA (pidió más explicación). Descartada: F6.
*   Pedido extra: que los mails de derivación muestren el **nombre del archivo** en vez del link pelado de Supabase.
*   **Plan confirmado:** Etapa 11 = F5 + F1 + nombres en los mails · 12 = F2 + F3 · 13 = F9 estadísticas + F7 · 14 = F8 · 15 = F4.
*   **F8 (decisión):** poder cargar en el caso la **mediación con link, fecha y hora**, que aparezca como recordatorio en PAS Tracker y en Google Calendar (botón "Agregar a Google Calendar" por evento).
*   **F4:** el usuario duda (los clientes probablemente sigan usando WhatsApp) pero le parece prolijo tenerlo; va al final. Idea: Supabase como "buzón de paso" que la app baja a la carpeta local y borra.
*   **F10:** descartado por ahora (no quiere pagar APIs de IA); no dejar estructura.


### 2026-09-23 — Etapa 10: Clientes en tabla + archivos seguros + limpieza de la base (✅ publicada, PR #11; SQL 07 y 08 ejecutados)
*   **`TabClientes` reescrito** como tabla de PAS clientes (derivadores + manuales): columnas PAS, En curso, Cobrados, Mis honorarios (neto de comisión, casos cobrados), Último caso; ordenables; buscador. Fila desplegable con mail, teléfonos (WhatsApp), "Editar PAS" (manuales), **"Nuevo caso"** y la lista de sus casos (activos primero); tocar un caso abre la ficha (`CasoOverlay`). En celular, filas de dos líneas.
*   **Fin del guardado masivo de casos:** el alta de caso desde Clientes inserta solo ese caso y abre su ficha; borrar un caso en Casos borra solo ese caso. `App.handleSaveCasos` y `handleDeletePasManual` se eliminaron; `handleCasoLocal` ahora también agrega casos nuevos y hay `handleQuitarCaso`. (`saveStorage("pas_casos")` queda solo para restaurar un backup.)
*   `monto_reclamado` se guarda como número desde la fila desplegable; `CampoMonto` redondea montos con decimales que vengan de la base.
*   **SQL `2026-09-23_07_storage.sql`:** bucket `casos` pasa a **privado** (solo administrador); `adjuntos` sigue público para que anden los links de los mails, pero cada PAS solo puede **subir** a su carpeta `<pas_id>/` y nadie más que el administrador puede listar, modificar o borrar. Borra las políticas anteriores de Storage.
    *   ✅ Ejecutado el 23/09. **Solo existe el bucket `adjuntos`**: `casos` no existe. **Decisión del usuario:** los documentos de los casos se guardan solo en la PC (carpeta local vinculada desde la ficha), para no pagar espacio en la nube. El código que intenta copiar a `casos` en Supabase falla sin avisar; queda para limpiar. Idea sin costo: poner las carpetas de casos dentro de la carpeta de Google Drive para escritorio y así quedan respaldadas en la nube.
*   **SQL `2026-09-23_08_limpieza.sql`** (en 4 pasos A–D; la versión en un solo bloque falló en el editor de Supabase con `relation "public" does not exist` y no aplicó nada): borra `dominio`, `compania` y el trigger puente; convierte `monto_reclamado` a `numeric` (entiende 800000, 800.000, 800.000,50, etc.; si hay un valor raro, frena y lo muestra); devuelve el esquema para regenerar `schema.sql`.
    *   ✅ Ejecutado el 23/09 (pasos A–C): `dominio`, `compania` y el trigger puente borrados; `monto_reclamado` ahora es `numeric` (no había valores raros).
*   **`schema.sql` regenerado** desde `information_schema` de producción (columnas, tipos y defaults reales; sin claves ni índices). Nota: el editor de Supabase muestra como máximo 100 filas por resultado.
*   **Deuda técnica que queda** (anotada en `schema.sql` con ⚠): `pas_casos.fecha_siniestro`, `fecha_derivacion`, `fecha_contacto_asegurado`, `fecha_inicio_reclamo`, `fecha_ultimo_movimiento` y `pas_historial.fecha` son **texto** en vez de `date`; `pas_contactos.id` es texto y el resto de los `pas_id` son `integer`; el teléfono del asegurado que carga el portal va a `tercero_contacto`; `notas_log` y `recordatorio` sin uso; tablas `aseguradoras`, `casos` y `gestiones_judiciales` sin uso. Código que intenta usar el bucket `casos` (no existe) en `utils/carpeta.js` y `utils/categorizarArchivo.js`.


### 2026-09-23 — Etapa 9: Acceso seguro + RLS (✅ publicada, PR #9; SQL 05 y 06 ejecutados)
*   **Entrada a la app en dos pasos** (`LoginGate.jsx`): (1) **una vez por navegador**, mail + contraseña de la cuenta de Supabase Auth (`atglexsolutions@gmail.com`); la sesión queda guardada en el navegador. (2) Cada vez que abrís la app en una pestaña nueva, el **PIN 3934** de siempre. A los **5 PIN incorrectos** se cierra la sesión y vuelve a pedir contraseña. Solo entran las cuentas de la tabla `pas_admins` (función `es_admin()`).
*   **Los datos se cargan recién después de entrar** (`App` → `LoginGate` → `AppPrincipal`); antes se descargaba todo aunque no pusieras el PIN.
*   Menú "Apariencia y backup" / "Más": **Cerrar sesión** (en este navegador).
*   `TabPortalUsuarios` (hoy `clientes/AccesoPortal.jsx`): el alta de usuarios del portal usa un cliente aparte (sin guardar sesión) para no reemplazar tu sesión de administrador.
*   Portal PAS: "Plazos por compañía" ahora sale de la función `plazos_companias()` (solo compañía, fechas y montos; sin nombres ni patentes), porque con RLS un PAS ya no puede leer casos ajenos.
*   **SQL:** `sql/2026-09-23_05_admin_y_funciones.sql` (paso 1: tabla `pas_admins`, funciones `es_admin`, `mi_pas_id`, `plazos_companias`; no cambia permisos) y `sql/2026-09-23_06_activar_rls.sql` (paso 2: **RLS en todas las tablas** de `public`, borra políticas viejas; administrador puede todo; cada PAS ve y deriva solo sus casos, ve los movimientos de sus casos, su usuario y su ficha de `pas_lista`). Al final del 06 está el script para volver atrás.
*   **Orden:** correr 05 → probar la preview → publicar → entrar con mail y contraseña en cada navegador (Chrome y celular) → recién ahí correr 06.
*   **RLS activo desde el 23/09** en las 15 tablas de `public` (incluye `aseguradoras`, `casos` y `gestiones_judiciales`, que la app no usa y quedaron solo para el administrador). El esquema `backup_20260922` no se expone por la API.
*   Nota honesta: el PIN sigue estando en el código (es un bloqueo rápido); la seguridad real la da la cuenta + RLS. **Pendiente:** revisar los permisos de Storage (buckets `casos` y `adjuntos`).


### 2026-09-23 — Etapa 8: Vista del cliente (✅ publicada, PR #8)
*   **`PortalCliente` reescrito** (`/?vista=cliente`): encabezado ATG Lex Solutions; el cliente entra con **patente + últimos 3 números del DNI**; ve "Hola, {nombre}", la compañía, una **línea de tiempo de 5 pasos** en palabras simples (con fecha de cada paso y una explicación de qué está pasando ahora según el estado), el **mensaje del estudio con su fecha** y firma, el ofrecimiento / lo que va a cobrar, y un botón de **WhatsApp** a +54 9 11 3313-3259 con el mensaje ya escrito (incluye la patente). Pensado para celular; modo oscuro según el sistema.
*   **Seguridad:** la vista ya no lee la tabla `pas_casos` directamente. Usa la función `consultar_caso_cliente(patente, dni)` (`sql/2026-09-23_04_acceso_cliente.sql`, *security definer*) que solo devuelve los campos que ve el cliente y solo si patente y DNI coinciden. Tras **5 intentos fallidos en 15 minutos** para una patente, se bloquea un rato (tabla `pas_cliente_intentos`). Los links viejos `?caso=<id>` ya no muestran el caso: piden patente y DNI.
*   Nueva columna `pas_casos.mensaje_cliente_fecha`, que un trigger completa solo cada vez que cambia el mensaje al cliente. Los mensajes anteriores quedan sin fecha.
*   **Ficha del caso:** campo **DNI del asegurado** en Datos (antes no se podía editar); en Resumen, botón **"Copiar link del cliente"** (`/?vista=cliente&patente=…`) y aviso si falta el DNI. El modal "Generar escrito" completa el DNI solo y, si el caso no lo tenía, lo guarda.
*   **SQL `2026-09-23_04` ejecutado** (23/09; hubo que cambiar `$$` por `$fn$` porque el editor de Supabase cortaba la función). Resultado: **43 casos en curso sin DNI**.
*   **Para cargarlos rápido:** en Casos, chip **"Sin DNI"** (casos en curso sin al menos 3 números de DNI) y campo **DNI del asegurado** en la fila desplegable, con guardado automático.
*   **Escrito con DNI con puntos:** el DNI se carga sin puntos (38554155) y en el escrito sale `38.554.155` (7 dígitos: `5.123.456`); si no tiene 7 u 8 números queda como se escribió (`generarEscrito.formatearDni`).
*   ~~Nota: mientras RLS siga apagado…~~ Resuelto en la etapa 9 (RLS activo).


### 2026-09-23 — Etapa 7: Portal PAS para celular + ajustes (✅ publicada junto con la etapa 6, PR #7)
*   **`PortalHome` rediseñado** (celular primero): encabezado ATG Lex Solutions con íconos; columna izquierda con resumen (tu comisión cobrada, próximo cobro, en curso / cobrados / total, lo que cobraron tus asegurados) y "Próximos cobros" con scroll; a la derecha pestañas **En curso / Cobrados / Todos**, buscador (si hay más de 5 casos) y tarjetas. Se quitaron los 9 filtros de estado y la columna fija "Futuros pagos". En celular todo va en una columna y hay un botón fijo **"+ Derivar caso"**; el formulario de derivar ocupa toda la pantalla.
*   **`PortalCasoCard` rediseñado**: nombre, compañía, patente, fecha de derivación, estado, **barra de 5 pasos** con nombres (Documentación → Reclamo → Negociación → Pago → Cobrado), mensaje del estudio y último movimiento. "Ver detalle" muestra montos (ofrecimiento, cobró el asegurado, tu comisión), fechas, movimientos y **Adjuntar documentación** (fotos o PDF) con aviso en la página en lugar de `alert()`.
*   `ui/BarraAvance.jsx` pasa a 5 pasos simples (`PASOS_SIMPLES`); también la usa la vista del cliente.
*   **Hoy**: "Para hacer" y "Cobros pendientes" ahora tienen **scroll propio** (sin "Ver las N"), a pedido del usuario.
*   **Filtros del portal** (pedido del usuario: con solo En curso / Cobrados / Todos no se podían ver los desistidos): pestañas **En curso / Cobrados / Desistidos / Todos** y, debajo, chips por estado con su cantidad (solo los estados presentes en la pestaña, ej. "En juicio 1"), con scroll horizontal en celular. Se quitó el estado viejo `filtrosEstados` que ya no se usaba.


### 2026-09-23 — Etapa 6: Prospección (✅ publicada, PR #7)
*   **Nueva pestaña "Prospección"** (`TabProspeccion`) reemplaza a Contactos y Contactados. Filtros: **Sin contactar** (lista paginada de `TabContactos`, con sub-filtros Todos / Con teléfono / Varios teléfonos / Sin teléfono), **Contactados** (con contacto, no derivan ni descartados), **Derivadores** y **Descartados** (`prospeccion/ListaContactados.jsx`, orden por contacto más reciente / hace más tiempo / nombre, "Mostrar más" de a 40).
*   **Decisión del usuario:** los tipos de respuesta (positivo, negativo, neutro, etc.) **quedaron viejos y no se usan más**. Registrar contacto (`ContactModal`) = fecha + cómo quedó: *Sigue en seguimiento*, *Deriva casos* o *Descartado*; `App.handleSaveContacto` guarda el contacto y actualiza `pas_derivadores` / `pas_descartados` según la elección. Los resultados viejos siguen en `pas_historial` pero no se muestran.
*   **`PASCard`** como fila compacta: nombre + etiqueta derivador/descartado, teléfono, "contactado hace N d · N veces"; WhatsApp gris que se pone verde al pasar el mouse. Al tocar: interruptores "Deriva casos" / "Descartado", mail, teléfonos (llamar o WhatsApp), fechas de contacto y "Registrar contacto". Sin marcas de recordatorios.
*   `usePASData` ahora también carga los contactos descartados (para la pestaña Descartados).
*   Menú: "Contactos" y "Contactados" pasan a "Prospección" (también en la barra del celular). Se eliminó `TabContactados.jsx`.


### 2026-09-23 — Etapa 5: Ficha del caso con pestañas (✅ publicada, PR #6)
*   **`CasoUnificado` reorganizado**: encabezado fijo con nombre, patente, compañía, PAS y fecha de derivación; indicador de guardado ("✓ Guardado / Sin guardar… / Guardando… / No se guardó · reintentar"); botones PDF y **Generar escrito** (principal); cerrar arriba a la derecha. Al cerrar con cambios pendientes, guarda antes.
*   **Línea de etapas** (`caso/EtapasCaso.jsx`): clic en una etapa cambia el estado; "Desistir"/"reactivar" aparte; "Deshacer" 6 s al pasar a Cobrado o Desistido.
*   **Pestañas**: Resumen (`caso/ResumenCaso.jsx`: próxima acción con plazo, mensaje al cliente, números del caso, últimos 3 movimientos con agregado rápido), Datos (`SeccionInfo` sin estado ni mensaje + `SeccionFechas`), Montos y honorarios (`SeccionMontos` con `CampoMonto` + `SeccionHonorarios`), Documentos (ahora con `ChecklistDocumental`, que existía pero no se mostraba), Bitácora (agregado rápido "movimiento de hoy + Enter"; "Con otra fecha…" abre el formulario). Todas las pestañas quedan montadas y ocultas para no perder la carpeta local vinculada.
*   Ya no aparece el aviso "✓ Caso guardado" en cada autoguardado (queda el indicador del encabezado). Se eliminó `CasoFooter.jsx`.
*   **Fix de guardado**: la ficha abierta desde Hoy o Casos (`CasoOverlay`) ya no vuelve a guardar **todos** los casos con `saveStorage` en cada autoguardado (podía pisar cambios hechos desde el portal); ahora solo actualiza la memoria con `handleCasoLocal` (que también hace el autobackup local). `TabClientes` todavía usa el guardado masivo.


### 2026-09-22 — Etapa 4: Casos en tabla con ficha desplegable (✅ publicada, PR #5)
*   **`TabCasos` reescrito**: buscador (asegurado, patente, PAS, compañía, siniestro), chips de filtro de una sola selección (Activos por defecto, Todos, y cada estado con su cantidad), tabla con columnas ordenables (Asegurado + patente, Estado, PAS, Compañía, Últ. mov., Monto). "Últ. mov." en ámbar si un caso activo lleva más de 30 días quieto. Monto mostrado = acordado → ofrecido → reclamado.
*   **Fila desplegable** (`casos/FilaExpandida.jsx`): clic en la fila la abre ahí mismo con estado (chips), próxima acción + plazo, mensaje al cliente y 4 montos (reclamado, ofrecido, mis honorarios, comisión PAS). **Guardado automático** a los 1,2 s, solo de los campos que cambiaron (`supabase.update().eq("id")`, no el upsert masivo), con indicador "Guardado / Guardando… / No se pudo guardar · reintentar". Al pasar a Cobrado o Desistido aparece "Deshacer" 6 s. La fila abierta no desaparece aunque su nuevo estado no entre en el filtro. "Abrir ficha completa" abre `CasoOverlay`; "Eliminar" pide confirmación.
*   `App.handleCasoLocal(pasId, caso)`: actualiza un caso solo en memoria (para ediciones ya guardadas en Supabase).
*   **Celular** (`hooks/useEsCelular.js`, corte 900 px): la tabla pasa a filas de dos líneas (nombre + monto, estado + compañía + último movimiento); la fila desplegada se apila en una columna.
*   `ui/CampoMonto.jsx`: campo de pesos con separador de miles; al enfocarlo selecciona todo para reemplazar el monto.
*   Pendiente para más adelante: usar la misma tabla dentro de cada PAS en "Clientes" (hoy sigue con tarjetas).


### 2026-09-22 — Etapa 3: Dashboard "Hoy" + pestaña Análisis (✅ publicada, PR #4)
*   **`src/utils/metricas.js`** (funciones puras): `aplanarCasos` (agrega `_pasId`/`_pasNombre`), `kpis`, `honorariosPorMes`, `cobrosPendientes`, `tareasPendientes`, `casosPorTramo` + `TRAMOS`.
*   **Dashboard "Hoy"** (`TabDashboard`): fila de 4 KPIs (honorarios del año con variación vs año anterior, por cobrar, en gestión, este mes vs mes anterior); **"Para hacer"** (`dashboard/ParaHacer.jsx`) = una sola lista ordenada por vencimiento que junta próximas acciones (con su plazo), cobros esperando pago (fecha estimada = firma + plazo de pago, o fecha de pago), honorarios facturados hace >30 días sin cobrar y recordatorios de contactos de la próxima semana. Clic en una tarea abre la ficha del caso encima (`caso/CasoOverlay.jsx`); los recordatorios llevan a Contactados.
*   **Ajustes pedidos por el usuario tras probar la vista previa:** los recordatorios de contactos (`pas_recordatorios`) **ya no se usan** (datos viejos en la tabla; la función se había abandonado), así que no aparecen en "Para hacer". Los cobros pendientes salen de "Para hacer" y tienen su **tarjeta compacta** en Hoy (`dashboard/CobrosResumen.jsx`, 6 filas, plazo + neto), además del detalle completo en Análisis (duplicado a propósito).
*   **Casos por etapa**: 5 tramos (Arranque, Reclamado, Negociación, Esperando pago, Cobrado) en tonos del color de acento de suave a pleno; desistidos aparte. Decisión: los 9 colores de estado no pasan el validador de color para daltonismo en un gráfico apilado, así que el tablero usa una escala ordinal de un solo tono + leyenda con números.
*   **Honorarios por mes** (`GraficoBarraMensual`): SVG al ancho real del contenedor (texto legible), eje con valores redondos, mes actual en acento, hover/clic muestra el monto; clic en un mes lista los casos cobrados ese mes.
*   **Nueva pestaña "Análisis"** (`TabAnalisis`): totales históricos, casos por estado, cobros pendientes en detalle, ranking de PAS y plazos por compañía. "Dashboard" pasa a llamarse "Hoy" en el menú.
*   **Plazos por compañía**: ya no es un gráfico de barras que mezclaba días y % en la misma escala; ahora son 3 números. Sin datos muestra un mensaje en lugar de cajas vacías.


### 2026-09-22 — Etapa 2: carga rápida + plazo en "Próxima acción" (✅ publicada, PR #3)
*   **Carga inicial liviana (`usePASData`)**: ya no descarga los ~51 mil `pas_contactos`. Trae el total (`count` head), las tablas chicas y **solo los contactos que se usan siempre** (con historial, casos, recordatorio o derivadores), pedidos por id en tandas de 150. Expone `totalContactos` y `agregarPas(p)`.
*   `traerTodo()` pagina de a 1000 (límite de Supabase por pedido): se usa para `pas_historial` y `pas_casos`, que antes se cortaban en silencio al pasar las 1000 filas (historial ya tenía 828).
*   **Pestaña Contactos**: consulta paginada a Supabase (40 por tanda, botón "Mostrar más"), búsqueda en el servidor por nombre/mail/teléfono con espera de 350 ms, orden por columna, conteos por vista = total en la base − contactados/descartados. Al contactar o marcar derivador, el contacto se suma a `pas` con `agregarPas`.
*   Fix: en Contactados, los filtros "Positivos" y "Negativos" buscaban `positivo`/`negativo` pero los resultados se guardan como `respondio_positivo`/`respondio_negativo` → nunca mostraban nada.
*   **Plazo de la próxima acción (pedido del usuario)**: nueva columna `pas_casos.proxima_accion_vence` (date) — SQL en `sql/2026-09-22_03_plazo_proxima_accion.sql`, ✅ **ejecutado en producción el 2026-09-22**. En la ficha: chips Hoy / 1 / 3 / 7 / 15 / 30 días o un número libre; muestra "Vence en N d" / "Vencido hace N d". El Dashboard ("Mis pendientes · por vencimiento") ordena del más vencido al más lejano; sin plazo al final. Si la columna todavía no existe, el guardado la omite para no romper. Helpers en `formatters.js`: `fechaLocalISO`, `fechaEnDias`, `diasHasta`, `describirPlazo` (fecha local, no UTC). Componente `ui/PlazoChip.jsx`.


### 2026-09-22 — Etapa 1 del rediseño: base visual, temas y bugs (✅ publicada, PR #2)
*   **Tokens de color en CSS:** `src/index.css` define `--bg, --card, --card2, --border, --border2, --text, --sub, --muted, --accent, --accent-ink, --on-accent, --ok, --warn, --bad, --info, --shadow`. `[data-theme="dark"]` y `[data-accent="marino|borgona|grafito"]` sobre `<html>` los redefinen. **Regla: no escribir colores hex en componentes**; usar `T.*` (de `THEME()`), `COLORES.*` o `var(--x)`. Para transparencias usar `alpha(color, pct)` de `utils/theme.js` (genera `color-mix`).
*   `utils/theme.js`: `THEME()` devuelve `var(--x)` (el parámetro dark quedó por compatibilidad); `COLORES` semánticos; `ACENTOS` (Dorado, Marino, Borgoña, Grafito); `alpha()`; `FONT` (escala).
*   `ThemeContext`: modo oscuro sigue al sistema si no hay elección guardada (`pas_tracker_dark_mode`); acento en `pas_tracker_acento`; expone `acento`, `setAcento`, `ACENTOS`. `index.html` aplica tema antes de pintar (sin parpadeo), carga IBM Plex Sans/Mono, `lang="es"`.
*   **Estados unificados:** `ESTADOS_CASO` y `estadoInfo` viven solo en `constants.js` (con campo `etapa` 0–7); `portalTheme.js` los re-exporta. Colores de estado en orden de avance, tonos medios válidos en claro y oscuro. Sin emojis.
*   **Componentes base nuevos** en `src/components/ui/`: `Icono.jsx` (íconos de línea SVG), `Boton.jsx` (primario/secundario/fantasma/peligro), `EstadoPill.jsx`, `BarraAvance.jsx` (portales; desistido no muestra avance).
*   **Navegación:** `SidebarNav` con íconos, menú "Apariencia y backup" (modo, color, backup). En ≤900 px pasa a **barra inferior** (Dashboard, Casos, Contactos, Clientes, Más). Layout con clases `.app-main`/`.app-content`; grillas inline de 3–4 columnas se reacomodan en celular vía CSS.
*   **Emojis eliminados** de la interfaz (títulos, botones, toasts); tamaños de letra mínimos 11 px.
*   **Bugs arreglados:** filtro seleccionado de Contactos en gris; colores de modo oscuro en modo claro; contenido visible sobre el encabezado fijo del caso; "Mis pendientes" ahora ordena por `fecha_ultimo_movimiento` (más antiguo primero); barra de avance de casos desistidos en portal PAS y vista cliente.
*   **Ficha del caso:** botonera sin colores arcoíris (una acción principal "Generar escrito"); en celular el modal ocupa toda la pantalla.
*   **Portal PAS:** encabezado con marca ATG Lex Solutions, botones con íconos, layout apilado en celular, columna "Futuros pagos" oculta si está vacía.


### 2026-09-22 — Propuesta de rediseño visual (APROBADA en líneas generales)
*   Documento (v2): https://claude.ai/artifact/3TGX6ipnw65AmWVFejXh3r (diagnóstico con capturas, maquetas de app, portal PAS y vista cliente, plan).
*   **Diagnóstico principal:** 73 colores hex de 3 paletas (theme.js dorado/marfil, índigo `#6366f1` + pizarra `#1e293b` heredados, `portalTheme.js` con otros colores de estado); 20 tamaños de fuente (algunos de 8–9 px); Inter declarada pero nunca cargada; emojis como íconos; Dashboard de 11 bloques apilados; casos en tarjetas; ficha del caso con 7 secciones apiladas; sin versión celular; 51.048 contactos cargados en 52 pedidos secuenciales al abrir.
*   **Bugs visuales detectados:** filtro seleccionado de Contactos sale gris (`VISTAS_C` sin `color`); colores de modo oscuro en modo claro (PASCard, FiltrosEstados, TabContactos); contenido que asoma sobre el encabezado fijo del modal del caso; "Mis pendientes" ordena por `updated_at` (columna inexistente); en el portal PAS un caso Desistido muestra la barra de avance completa (incluye el verde de Cobrado).
*   **Portal PAS:** layout de escritorio con dos columnas fijas (filtros + futuros pagos); inutilizable en celular; identidad violeta distinta a la app; "Plazos por compañía" usa datos de todos los PAS; `alert()` al subir documentación.
*   **Vista cliente (`?vista=cliente`):** 🔴 privacidad — con solo la patente se ve nombre del asegurado, compañía y montos. Sin marca del estudio ni contacto; etapas en lenguaje interno.
*   **Decisiones del usuario:**
    *   Un solo estilo visual basado en theme.js (se abandona el fondo azul pizarra). ✅
    *   Dashboard "Hoy" orientado a tareas por urgencia. ✅
    *   Casos en **tabla con fila desplegable** (edición rápida inline) + "Abrir ficha completa" con pestañas. ✅
    *   Campos editables en el lugar, sin modo edición, con autoguardado e indicador "Guardado"; "Deshacer" al cambiar a Cobrado/Desistido. (propuesto)
    *   Contactos + Contactados unificados en "Prospección". ✅
    *   **Temas de color:** dorado principal + Marino, Borgoña y Grafito (cada uno claro/oscuro), elegibles por el usuario. (propuesto a pedido)
    *   **App 100% funcional en celular** (barra de navegación inferior). ✅
    *   Rediseñar también el portal PAS y la vista del cliente. ✅
*   **Plan (8 etapas, un PR cada una, celular incluido en todas):** 1) base visual + temas + bugs, 2) carga rápida de contactos, 3) Dashboard "Hoy", 4) Casos en tabla con fila desplegable, 5) ficha del caso completa, 6) Prospección, 7) Portal PAS, 8) Vista del cliente (acceso con patente + DNI o link único).
*   **Respuestas del usuario (2026-09-22):**
    *   Marca en portal y vista cliente: **ATG Lex Solutions** (logo pendiente, por ahora iniciales "ATG").
    *   Contacto de clientes: WhatsApp **+54 9 11 3313-3259** — Dr. Alexis Torres Gaveglio.
    *   Acceso del cliente: **patente + últimos 3 dígitos del DNI** (`dni_asegurado`). Para que sea seguro de verdad hace falta una función en Supabase (RPC `security definer`) + RLS; se hace junto con la tarea de RLS.
    *   "Plazos por compañía" **se mantiene en el portal PAS** (sirve cuando el PAS no tuvo casos con esa compañía), pero sin mostrar cantidad de casos ni datos personales: solo promedios.
    *   Modo oscuro: sin preferencia → **por defecto sigue el tema del sistema**; el botón manual se mantiene y su elección queda guardada.
