# TRIGGER — all-for-one

Si eres una nueva sesión/agente, ejecuta este protocolo antes de escribir código:

1. Lee `AGENTS.md` en `/home/d4mag3/Documents/Repos/supabase-builder-day/AGENTS.md`.
2. Lee el archivo padre en Obsidian:
   `/home/d4mag3/Documents/notas/ObsidianNotes/Sinc/all-for-one/00_PADRE.md`
3. Lee `20_PREGUNTAS.md` y evita reabrir decisiones ya cerradas.
4. Crea tu archivo de sesión en:
   `/home/d4mag3/Documents/notas/ObsidianNotes/Sinc/all-for-one/agents/<tu-sesion>.md`
5. Trabaja de forma atómica y paralela; no escribas archivos asignados a otros agentes.
6. Al terminar cada micro-tarea, agrega una entrada append-only en `30_FEED.md`.
7. Si algo bloquea el avance, márcalo como `BLOQUEANTE` en `20_PREGUNTAS.md` y reporta al usuario.

Reglas críticas:
- No PRs durante hackathon.
- Commits atómicos locales.
- Push cada 10 commits o al cerrar etapa.
- Tests mínimos: smoke/build/typecheck.
- Supabase obligatorio.
- Skills/MCPs se instalan solo tras auditoría.
- Nunca commitear secretos ni `.devin/mcp_config.local.json`.
- Playwright solo con plan previo y pocas acciones.

Primera respuesta esperada de una sesión que entra:

```md
Entendido. Leí AGENTS.md + TRIGGER + 00_PADRE.
Mi sesión será `<id>`.
Voy a trabajar en `<objetivo atómico>` y reportaré en `agents/<id>.md` + `30_FEED.md`.
```
