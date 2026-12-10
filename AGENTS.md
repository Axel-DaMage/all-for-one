# AGENTS.md — all-for-one

> Hackathon express: prototipo funcional en 60 minutos. Este archivo es la fuente de verdad operativa para cualquier sesión/agente que trabaje en el proyecto.

## 0. Fuente de verdad y coordinación multi-sesión

- Proyecto local: `/home/d4mag3/Documents/Repos/supabase-builder-day`
- Repo remoto: `https://github.com/Axel-DaMage/all-for-one`
- Supabase: `all-for-one`, project_ref `ibfdpfvumlhrgbaayjqi`, org `builder-day`, region `sa-east-1`
- Vault Obsidian activo: `/home/d4mag3/Documents/notas/ObsidianNotes/Sinc/all-for-one`
- Archivo padre: `/home/d4mag3/Documents/notas/ObsidianNotes/Sinc/all-for-one/00_PADRE.md`
- Trigger de entrada para nuevas sesiones: `/home/d4mag3/Documents/Repos/supabase-builder-day/TRIGGER_ALL_FOR_ONE.md`

Protocolo obligatorio:
1. Leer este `AGENTS.md`.
2. Leer `TRIGGER_ALL_FOR_ONE.md`.
3. Leer el archivo padre de Obsidian.
4. Crear/actualizar un archivo propio en `Sinc/all-for-one/agents/<sesion>.md`.
5. Registrar cada avance importante en `30_FEED.md` usando append-only.
6. No sobrescribir decisiones de otros agentes; si hay conflicto, abrir una nota en `20_PREGUNTAS.md` y marcarla como `BLOQUEANTE` o `NO BLOQUEANTE`.

## 1. Misión del producto

Construir `all-for-one`, una plataforma/installer que combine:

- La experiencia simple de instalación tipo Artemisa: preguntas mínimas en web y terminal.
- Spec Driven Development, ADev y metodologías seleccionadas dinámicamente según el proyecto.
- Automatización autónoma de instalación/auditoría de skills y MCPs.
- Features tipo Hermes: self-healing, model benchmarking, `curated_models.json`, doctor/diagnóstico, ranking de modelos, configuración de proveedores IA personalizables.
- Supabase como backend obligatorio para datos, métricas, usuarios, eventos e inteligencia de mejora autónoma.
- Exportación de un `AGENTS.md` completo/specífico para CLIs, apps de IA, providers personalizados, Gems/webs y agentes.

## 2. Reglas no negociables de la hackathon

1. **Subagentes infinitos y atomicidad extrema**
   - Fan-out paralelo siempre que existan tareas independientes.
   - Cada subagente recibe una única misión atómica, contexto completo y archivos disjuntos.
   - Ningún par de subagentes escribe los mismos archivos.
   - Perfiles preferidos: `subagent_explore` para investigación, `worker` para implementación, `tester` para verificación, `reviewer` para revisión.

2. **Desarrollo 100% local primero**
   - No abrir Pull Requests durante la hackathon: generan cuello de botella.
   - Commits atómicos en local.
   - Push directo a GitHub/prod cada 10 commits o al cerrar una etapa crítica, lo que ocurra primero.
   - No push force salvo confirmación formal `Procede`.

3. **Tests mínimos**
   - Sin CI pesado ni suites grandes durante el prototipo.
   - Solo smoke tests fundamentales: build/typecheck, instalación básica, endpoint/vista principal, inserción/consulta Supabase crítica.
   - Verificación manual rápida con Playwright solo donde aporte valor visual/funcional.

4. **Arquitectura por producto, no por hype**
   - Única tecnología obligatoria: **Supabase**.
   - Stack recomendado para velocidad de prototipo: TypeScript monorepo simple, con web ligera y CLI Node.
   - No sobrediseñar microservicios. Todo lo invisible al usuario puede ser backend simple, scripts, SQL y jobs.

5. **Skills y MCPs antes de implementar**
   - Instalar/auditar skills y MCPs necesarios antes del desarrollo.
   - Supabase skill ya instalada en `.devin/skills/supabase`.
   - Supabase MCP ya configurado en scope local; credenciales/secretos nunca se commitean.

6. **Licencia**
   - GPL-3.0.

## 3. Decisiones de arquitectura para prototipo

Decisión rápida para avanzar en modo turbo:

```text
all-for-one/
  apps/
    web/                 # landing + preguntas simples + vista métricas minimalista
  packages/
    core/                # specs, planner, auditoría skills/MCPs, telemetry events
    cli/                 # instalador terminal y preguntas autónomas
    hermes/              # self-healing, doctor, curated models, benchmark ranking
  supabase/
    migrations/          # schema, RLS, views
    seed/                # datos mínimos demo
  ops/
    scripts/             # automatización local: setup, doctor, benchmark, release
  .devin/
    skills/              # skills auditadas del proyecto
    mcp_config.local.json# NO COMMIT: credenciales locales/MCP
```

Razonamiento:
- TypeScript permite compartir tipos entre CLI, web y core.
- Web puede ser una app ligera orientada a contenido/landing y dashboard simple.
- CLI debe ser portable y rápido de probar localmente.
- Supabase concentra persistencia, auth futura, métricas, modelos y eventos.

## 4. Spec funcional del producto

### 4.1 Installer web y CLI

Objetivo: instalar/configurar `all-for-one` con preguntas estúpidamente simples.

Preguntas máximas v1:
1. ¿Dónde instalar? `cli`, `web`, `app IA`, `provider custom`, `gem`.
2. ¿Modo de autonomía? `normal`, `turbo`, `autonomous`.
3. ¿Activar telemetría/mejoras autónomas? `sí/no`.
4. ¿Qué providers IA usar? lista simple: Cognition, OpenAI, Anthropic, Google, custom.
5. ¿Instalar MCPs/skills recomendados? `sí/no`.
6. ¿Aplicar protocolo `Procede` para acciones administrativas? `sí/no`.

La terminal debe preguntar de forma autónoma solo lo estrictamente necesario. Todo lo inferible se autodetecta: stack, package manager, OS, MCPs existentes, skills existentes, git remote, framework, tests disponibles.

### 4.2 Spec Driven Development

El sistema debe:
- Leer specs existentes o generar specs desde cero.
- Decidir metodología según el proyecto: ADev, Spec Driven Development, TDD ligero solo si hay tiempo, trunk-based local.
- Generar un `AGENTS.md` específico del proyecto destino.
- Generar tareas atómicas para subagentes.
- Mantener trazabilidad: decisión → spec → archivo → verificación.

### 4.3 Automatización skills/MCPs

Pipeline:
1. Detectar stack desde manifests y archivos.
2. Buscar skills/MCPs relevantes.
3. Auditar seguridad antes de instalar.
4. Instalar solo si `CLEAN`.
5. Verificar descubrimiento.
6. Reportar tabla con verdicts.

Nunca instalar skills sin auditoría. Nunca commitear secretos. `.devin/mcp_config.local.json` y `.env*` quedan fuera de git.

### 4.4 Hermes-like features

Implementar en `packages/hermes`:
- Self-healing autónomo: procesos, puertos, logs, memoria, disco, recuperación conservadora.
- `curated_models.json`: lista curada de modelos activos, velocidad/costo/calidad.
- `auto_benchmark_models.js` o equivalente TS compilado a JS: benchmark de latencia y ranking.
- Doctor: diagnóstico de entorno, MCPs, skills, Supabase, git, permisos.
- Provider adapters: Cognition/OpenAI/Anthropic/Google/custom.
- Policy engine: cuándo pedir `Procede` y cuándo operar autónomamente.

## 5. Supabase spec v1

Usar Supabase para persistencia y métricas. RLS siempre activado en tablas expuestas.

Tablas mínimas:
- `profiles`: usuarios opcionales; `id`, `github_username`, `created_at`.
- `installations`: `id`, `user_id`, `target`, `mode`, `telemetry_opt_in`, `created_at`.
- `events`: `id`, `installation_id`, `event_type`, `payload jsonb`, `created_at`.
- `model_benchmarks`: `id`, `model`, `provider`, `latency_ms`, `success`, `cost_estimate`, `score`, `created_at`.
- `skill_installs`: `id`, `installation_id`, `skill`, `verdict`, `scope`, `created_at`.
- `mcp_installs`: `id`, `installation_id`, `server`, `transport`, `enabled`, `created_at`.

Vista métricas:
- `public_metrics`: agregados mínimos para mostrar instalaciones activas, usuarios, benchmarks promedio, skills instaladas, MCPs activos y datos GitHub del repo.

Privacidad:
- Telemetría opt-in.
- No guardar secretos.
- Pseudominimizar user data.
- `service_role` jamás en frontend.

## 6. Frontend spec

Estilo visual obligatorio:
- Base full blanco/negro con toggle que invierte colores.
- Acentos Chile: rojo, azul y blanco.
- Inspiración visual: Supabase Builder Day Santiago + estilo minimalista propio tipo `joidy-web`.
- Tipografía general: Fira Code.
- Título: Bitcount Grid Single.
- Cajas limpias, terminal/código, colores básicos.
- Animación infinita fluida tipo isla/playa minimalista: olas, rocas, pájaros, movimiento constante pero simple.
- Extremadamente simple, bonito, centrado, accesible, intuitivo.
- Mucho texto explicativo pero jerarquizado y escaneable.
- Iconos simples.
- Landing sin funciones complejas; la complejidad backend no tiene vista.
- Vista de métricas muy minimalista con gráficos simples.

Accesibilidad:
- Contraste fuerte en ambos modos.
- Animación con `prefers-reduced-motion`.
- Focus visible.
- HTML semántico.

## 7. Vista de métricas

Mostrar solo lo esencial:
- Instalaciones totales/activas.
- Usuarios que usan la herramienta.
- Estado GitHub: estrellas, forks, issues si está disponible.
- Ranking de modelos por latencia/score.
- Skills y MCPs instalados.
- Gráficos minimalistas centrados.

## 8. Protocolo Git/CI hackathon

- Inicializar git local si no existe.
- Rama principal de trabajo: `main` salvo que el usuario indique otra.
- Commits pequeños y atómicos.
- Push cada 10 commits o al cerrar etapa.
- Sin PRs durante hackathon.
- CI mínimo: un solo job opcional de build/typecheck/smoke.
- No perder tiempo en coverage, matrices, tests extensos ni pipelines complejos.

Formato commit:
- Mensaje en inglés, corto y orientado al porqué.
- Autor humano según reglas globales.

## 9. Protocolo Playwright eficiente

Antes de usar Playwright MCP:
1. Definir objetivo exacto.
2. Definir URL y estado esperado.
3. Definir máximo de acciones.
4. Capturar solo evidencias necesarias.
5. No explorar sin plan.
6. Preferir una sola pasada: abrir → validar layout → validar toggle → validar métricas → screenshot/console errors.

Plan máximo recomendado:
- 1 navegación inicial.
- 1 screenshot hero.
- 1 click toggle.
- 1 screenshot modo invertido.
- 1 revisión consola.
- 1 revisión métricas.

## 10. Comunicación Obsidian

Archivos:
- `00_PADRE.md`: contexto maestro y decisiones.
- `10_DECISIONES.md`: decisiones finales y bloqueos resueltos.
- `20_PREGUNTAS.md`: preguntas abiertas para humano.
- `30_FEED.md`: log append-only de todos los agentes.
- `40_ETAPAS.md`: estado por objetivo/etapa.
- `agents/<sesion>.md`: trabajo individual por sesión.

Formato de entrada en `30_FEED.md`:

```md
## [YYYY-MM-DD HH:mm] sesion=<id> etapa=<n> estado=<done|blocked|progress>
- Hecho:
- Siguiente:
- Bloqueos:
- Archivos tocados:
```

## 11. Plan flash de 60 minutos

### Etapa 0 — 0 a 5 min: Setup y coordinación
- AGENTS.md, trigger, vault, skill Supabase, MCP Supabase, gitignore.
- Confirmar preguntas bloqueantes.

### Etapa 1 — 5 a 15 min: Base repo y specs
- Init repo, LICENSE GPL-3.0, package base, estructura monorepo.
- Specs iniciales de core/CLI/web.

### Etapa 2 — 15 a 30 min: Supabase schema + core
- Migraciones SQL/RLS/views.
- Core types, telemetry events, curated models.

### Etapa 3 — 30 a 45 min: Web landing + métricas
- Landing minimalista completa.
- Toggle b/n.
- Animación isla/playa.
- Vista métricas con datos mock/Supabase.

### Etapa 4 — 45 a 55 min: CLI installer + Hermes mínimo
- Preguntas terminal.
- Skill/MCP installer skeleton.
- Self-healing/doctor/benchmark skeleton.

### Etapa 5 — 55 a 60 min: Smoke + push
- Build/typecheck.
- Smoke principal.
- Commit final y push si corresponde.

## 12. Preguntas abiertas para el humano

Ver también `20_PREGUNTAS.md`.

Bloqueantes:
1. ¿Confirmas vault `/home/d4mag3/Documents/notas/ObsidianNotes/Sinc/all-for-one` como canal maestro?
2. ¿Repo GitHub destino: crear `Axel-DaMage/all-for-one` nuevo o usar otro nombre/repo?
3. ¿Supabase: crear proyecto nuevo `all-for-one` o usar proyecto existente? Si existe, necesito `project_ref`.
4. ¿Dominio/brand final es exactamente `all-for-one`?
5. ¿Telemetría de usuarios será opt-in explícita desde v1? Recomendación: sí.

No bloqueantes, decididas por defecto salvo objeción:
- TypeScript monorepo simple.
- Web ligera + CLI Node.
- Landing primero, backend invisible.
- Tests solo smoke.
- GPL-3.0.

## 13. Definition of Done del prototipo

- Repo local estructurado.
- Landing visible y estéticamente consistente.
- Toggle b/n funcionando.
- Animación infinita fluida.
- Vista métricas minimalista.
- Supabase schema definido o aplicado.
- CLI installer responde preguntas básicas.
- Skill/MCP installer con auditoría inicial.
- Hermes doctor/self-healing/benchmark skeleton.
- Obsidian actualizado.
- Smoke checks pasan.
- Push según política.
