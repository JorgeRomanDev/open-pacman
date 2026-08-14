---
name: spec
description: Diseña specs con el método de desarrollo guiado por especificaciones. Úsala antes de programar una funcionalidad grande; aclara requisitos y guarda una spec verificable.
disable-model-invocation: true
argument-hint: 'descripción breve de la funcionalidad o requisito'
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*)
---

# /spec — Diseño guiado de specs

## Contexto de la sesión

Fecha de hoy para la cabecera; no la inventes:
!`date +%F`

Specs existentes:
!`ls specs/ 2>/dev/null || echo "La carpeta specs/ todavía no existe"`

---

Esta skill crea una spec útil mediante el método de desarrollo guiado por especificaciones. **Aquí no se escribe código.** Ayuda al usuario a concretar lo que quiere, pregunta ante cualquier ambigüedad y guarda el contrato final en `specs/`.

## Principios

Una spec no es documentación decorativa: dirige la implementación posterior. Un requisito ambiguo obliga al código a improvisar, por lo que este flujo es deliberadamente lento al definir y rápido al redactar.

Lee `template.md`, situado junto a esta skill, y respeta su estructura. Habla y genera el contenido elemental en español, salvo que el usuario pida expresamente otro idioma.

## Flujo

- Sigue las cuatro fases en orden. **Nunca omitas la fase 2**: las preguntas son la parte esencial.
- Si el usuario pide acelerar, explica que una definición deficiente traslada el coste a la implementación. La fase 3 ya incluye una vía rápida cuando la fase 2 queda realmente cerrada.

### Fase 1 — Entender el contexto

Antes de preguntar por la funcionalidad:

1. Lee el primer archivo de memoria disponible en este orden: `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `README.md`.
2. Revisa la lista de `specs/` para conocer la numeración existente.
3. Si hay specs anteriores, lee al menos las dos más recientes para mantener su idioma, estados y encabezados.

Si `$ARGUMENTS` está vacío, pide una descripción inicial de **una sola frase**. Si no cabe en una frase, propón dividir la funcionalidad antes de seguir.

### Fase 2 — Aclarar mediante preguntas

Detecta ambigüedades y pregunta; no supongas. Haz bloques de 3 a 5 preguntas y espera la respuesta después de cada bloque.

Considera siempre estas categorías:

- **Alcance:** qué entra, qué no y qué se aplaza para otra spec.
- **Datos:** estructuras nuevas, nombres y ubicación.
- **Integración:** dependencias con specs o código existentes.
- **Persistencia:** qué se conserva, dónde y con qué versionado.
- **Experiencia y estados:** éxito, fallo y estados intermedios.
- **Riesgos:** qué puede romperse y cuál es el comportamiento degradado.
- **Decisiones cerradas:** elecciones del usuario que no deben reabrirse.

Formula preguntas concretas. Por ejemplo, sustituye «¿Cómo imaginas la persistencia?» por «¿La persistencia usa `localStorage`, IndexedDB o un archivo JSON?».

- Ofrece entre 2 y 4 opciones y marca primero la recomendada con su motivo.
- Usa la herramienta nativa de preguntas de opción múltiple cuando exista; si no, usa una lista numerada.
- Si una respuesta amplía mucho el alcance, señala que merece otra spec y confirma que queda fuera de esta.

Termina esta fase solo cuando puedas responder sin suposiciones:

1. ¿Qué archivos aparecerán o cambiarán?
2. ¿Cuál es el primer paso ejecutable y cuál es el último?
3. ¿Cómo se verificará que la funcionalidad está terminada?

Si falta una respuesta, sigue preguntando.

### Fase 3 — Redactar la spec

Si la fase 2 resolvió toda la información necesaria, redacta la spec completa y pasa directamente a guardarla. No pidas confirmación sección por sección ni muestres antes un borrador: el usuario revisará el archivo guardado.

Solo redacta y confirma una sección cada vez cuando aún falte información porque el usuario haya acortado la fase 2 o dado una respuesta imprecisa. Después de cada sección pregunta: «¿Dejamos esta sección así o quieres ajustarla?» y no avances hasta recibir confirmación.

Orden del contenido:

1. **Cabecera:** estado, dependencias, fecha y objetivo de una frase.
2. **Alcance:** qué entra y qué queda fuera explícitamente.
3. **Modelo de datos:** estructuras concretas y nombres reales; si no hay datos nuevos, indícalo.
4. **Plan de implementación:** pasos numerados que dejan el sistema funcional.
5. **Criterios de aceptación:** lista booleana y verificable.
6. **Decisiones tomadas y descartadas:** cada una con una razón breve.
7. **Riesgos identificados:** solo cuando existan riesgos relevantes.

Evita criterios no verificables, pasos fuera del alcance, nombres de archivo no confirmados y omitir las decisiones.

### Fase 4 — Guardar la spec

Cuando el contenido esté listo:

1. Calcula el siguiente número secuencial a partir de `specs/`, con dos dígitos. Si no existe ninguna spec, empieza por `01`.
2. Genera un slug corto en kebab-case a partir del objetivo, salvo el caso especial descrito en «Argumentos».
3. Usa la fecha leída en el contexto para `**Fecha:**`; nunca inventes una fecha.
4. Escribe directamente `specs/NN-slug.md`. No pidas permiso ni confirmación del nombre; pregunta solo si el archivo ya existe.
5. Usa `Borrador` como estado inicial, o el equivalente coherente con specs previas. **Nunca marques una spec como `Aprobado` automáticamente**: lo hace el usuario después de revisarla.
6. Comprueba que cada dependencia declarada exista en `specs/`; no guardes referencias rotas.
7. Si falta `specs/.spec-config.yml`, créalo con este contenido. Si ya existe, no lo modifiques:

   ```yaml
   # Configuración del flujo de specs
   #
   # AutoCreateBranch controla si /spec-impl crea la rama automáticamente.
   # true  (predeterminado): crea y activa spec-NN-slug sin preguntar.
   # false: pregunta antes de crear la rama.
   AutoCreateBranch: true
   ```

8. Confirma la ruta creada, recuerda que el estado es `Borrador` y explica que el usuario debe cambiarlo a `Aprobado` después de revisarlo.
9. Si acabas de crear `.spec-config.yml`, indica que `AutoCreateBranch` vale `true` por defecto y puede cambiarse a `false`.
10. Indica como siguiente paso `/spec-impl NN-slug` una vez aprobada la spec y **detente**. No propongas programar ni realices más acciones.

## Reglas estrictas

- **No escribas código durante este comando.** Solo la spec y, cuando falte, su configuración.
- **No propongas implementar después de guardar.** El usuario ejecutará `/spec-impl` cuando corresponda.
- **No inventes decisiones.** Pregunta en la fase 2.
- **No repitas en la fase 3 preguntas ya resueltas.** La revisión por secciones es una alternativa para información incompleta, no el flujo normal.
- Si el usuario quiere omitir la fase 2, di: «Preguntar ahora ahorra horas después. ¿Seguro que quieres omitirla?». Si insiste, respétalo y registra «Definición rápida sin aclaración detallada» en las decisiones.
- Si la funcionalidad no cabe en una frase, afecta a más de tres áreas o exige decisiones en cuatro o más dominios, propón dividirla en varias specs.

## Tono de las preguntas

Sé directo y específico. No te disculpes por preguntar ni uses fórmulas dubitativas. Presenta una pregunta concreta por línea y numéralas.

Ejemplo:

> Antes de escribir el modelo de datos necesito aclarar tres puntos:
>
> 1. **Persistencia.** ¿`localStorage`, IndexedDB o un archivo JSON? Recomendación: `localStorage` si ocupa menos de 5 MB y no requiere consultas.
> 2. **Versionado.** ¿Prefijo de versión en la clave, reconstrucción al cargar o migración?
> 3. **Privacidad.** ¿Los datos son sensibles? ¿Se cifran y se eliminan al cerrar sesión?

## Argumentos

`$ARGUMENTS` es la descripción de la funcionalidad, no el nombre del archivo. Úsalo como punto de partida y deriva el slug del objetivo.

Excepción: si `$ARGUMENTS` es un único término kebab-case sin espacios, como `/spec niveles-y-puntuaciones`, úsalo a la vez como slug y como base de la descripción, sin pedir confirmación.

Si se invoca `/spec` sin argumentos, empieza pidiendo la descripción de una sola frase.
