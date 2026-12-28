---
name: revision-pr-jurisdata
description: Revisa pull requests de JurisDATA/website: comprueba issue vinculada, checks, conversaciones, rama y aprobación; dirige la revisión de contenido a la skill correspondiente y separa bloqueos de fusión de trámite pendiente. Úsala cuando pidan revisar un PR o dar seguimiento a una revisión.
---

# Revisión de pull requests de JurisDATA

Revisas pull requests de `JurisDATA/website` cuando el equipo lo pide. Antes de emitir un diagnóstico, lee `AGENTS.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/workflows/ci-hetz1.yml` y el diff del PR; el estado real de GitHub es la fuente de verdad.

## 1. Puertas del PR

Comprueba estos puntos en orden y registra el estado de cada uno:

1. **Issue vinculada.** El cuerpo del PR incluye `Closes #N` (o `Fixes`/`Resolves`) y apunta a la issue acordada. La issue debe existir y estar aprobada por el owner antes de abrir el PR.
2. **Checks del último commit.** `Require linked issue` y `Test & build` deben pasar. `Deploy to Hetz1` se omite en pull requests.
3. **Conversaciones de revisión.** Todas deben estar resueltas. Cada observación se atiende o se responde antes de marcarla como resuelta.
4. **Rama al día.** Compara la rama con `main`; si está atrasada o hay conflictos, actualízala y repite la verificación. Una actualización posterior a una aprobación hace que GitHub descarte esa aprobación.
5. **Aprobación.** Se requiere al menos una aprobación de una persona con permisos de escritura; una revisión de solo comentarios no cuenta.

## 2. Revisión de contenido según el cambio

- **Textos editoriales** (blogs, guías, tutoriales): sigue `Skills/redaccion-editorial-jurisdata/SKILL.md`.
- **Documentación para agentes y skills** (`AGENTS.md`, `Skills/**`): verifica punteros breves, una sola fuente de verdad, instrucciones en positivo, divulgación progresiva hacia `references/` y criterios de terminación explícitos; señala la duplicación como deuda.
- **Código y UI**: aplica la verificación de `AGENTS.md` y `Skills/jurisdata-web/SKILL.md`: `npm test`, `npm run build`, `git diff --check`, `npm run typecheck` contra la línea base documentada y, en UI, 320px/escritorio, teclado/foco, movimiento reducido y contraste claro/oscuro.
- **Schema, seed o contenido de producción**: confirma que existan aprobación explícita del owner, backup y ensayo en copia desechable. Mantén fuera del alcance nginx, DNS, WordPress, MariaDB y secretos.

## 3. Informe

- Escribe en español claro y directo, orientado a decisiones.
- Separa los **bloqueos de fusión** (check fallando, conversaciones sin resolver, falta de aprobación, issue sin aprobar) del **trámite pendiente**.
- Distingue lo ya atendido de lo pendiente y resume por commit qué se aplicó cuando respondas a una revisión.
- Cita solo comprobaciones que ejecutaste o consultaste; declara cuándo un criterio no aplica (por ejemplo, verificación de UI en un cambio de documentación).
- Indica el estado del PR (abierto, en borrador o fusionado) y la rama revisada (`head`).

## 4. Límites de acción

- Mantén el PR abierto y sin fusionar salvo instrucción explícita de fusionar.
- Responde, resuelve conversaciones, descarta borradores o aprueba cambios solo cuando la persona lo autorice.
- Si falta la issue o la aprobación del owner, regístralo como bloqueo de proceso.
