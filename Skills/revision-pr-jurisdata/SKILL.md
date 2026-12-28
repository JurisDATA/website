---
name: revision-pr-jurisdata
description: Revisa pull requests de este repositorio: comprueba issue vinculada, checks, conversaciones, rama y aprobación; dirige la revisión de contenido a la skill correspondiente y separa bloqueos de fusión de trámite pendiente. Úsala cuando pidan revisar un PR o dar seguimiento a una revisión.
---

# Revisión de pull requests de JurisDATA

Revisas pull requests de este repositorio cuando el equipo lo pide. Antes de emitir un diagnóstico, lee `AGENTS.md`, `.github/PULL_REQUEST_TEMPLATE.md`, los workflows de `.github/workflows/` y el diff del PR; consulta el estado real de GitHub como fuente de verdad.

Para la revisión basada en evidencia (checks, investigación, pasadas y veredicto), sigue `Skills/judge/SKILL.md`. Esta skill cubre las puertas de proceso del repositorio y el enrutamiento de la revisión de contenido.

## 1. Puertas del PR

Comprueba estos puntos en orden y registra el estado de cada uno:

1. **Issue vinculada.** El cuerpo del PR debe declarar el cierre con el formato del PR template (por ejemplo `Closes #N`) y apuntar a la issue acordada. Verifica que la issue existe y cumple la regla de aprobación de `AGENTS.md`.
2. **Checks del último commit.** Consulta `gh pr checks` y exige los checks obligatorios definidos en los workflows de `.github/workflows/` y en el ruleset de la rama base; los jobs de deploy no corren en pull requests.
3. **Conversaciones de revisión.** Todas deben estar resueltas. Cada observación se atiende o se responde antes de marcarla como resuelta.
4. **Rama al día.** Compara la rama con la rama base; si está atrasada o hay conflictos, actualízala y repite la verificación. Una actualización posterior a una aprobación puede descartar esa aprobación según el ruleset.
5. **Aprobación.** Exige las aprobaciones configuradas en el ruleset de la rama base por parte de personas con permisos de escritura; una revisión de solo comentarios no cuenta.

## 2. Revisión de contenido según el cambio

- **Textos editoriales** (blogs, guías, tutoriales): localiza y sigue la skill de redacción editorial vigente en `Skills/`.
- **Documentación para agentes y skills** (`AGENTS.md`, `Skills/**`): verifica punteros breves, una sola fuente de verdad, instrucciones en positivo, divulgación progresiva hacia `references/` y criterios de terminación explícitos; señala la duplicación como deuda.
- **Código y UI**: aplica la verificación definida en `AGENTS.md`, `Skills/jurisdata-web/SKILL.md` y los workflows de `.github/workflows/`; no dupliques aquí la lista de comandos.
- **Schema, seed o contenido de producción**: aplica las reglas de producción de `AGENTS.md`.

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
