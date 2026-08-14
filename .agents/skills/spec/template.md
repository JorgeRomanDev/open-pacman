# Plantilla para una spec útil

Esta es la referencia que consulta la skill `/spec`. Cada sección explica su propósito y muestra un ejemplo mínimo. **No debe copiarse literalmente**: define la estructura que debe respetarse.

---

## Cabecera

Toda spec empieza con metadatos en una cita, sin tablas ni bloques adicionales:

```markdown
# SPEC NN — Título corto y descriptivo

> **Estado:** Borrador
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** AAAA-MM-DD
> **Objetivo:** Una sola frase. Si hacen falta dos, la funcionalidad es demasiado grande.
```

**Estados válidos:** `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

Usa siempre estas etiquetas en español dentro de este repositorio. El objetivo debe poder entenderse en cinco segundos y ocupar una sola frase; si no cabe, divide la funcionalidad.

---

## Sección 1 — Por qué existe esta spec (opcional)

Úsala solo cuando la spec tome decisiones poco evidentes o rompa patrones del proyecto. Explica brevemente el porqué, no el contenido que se detallará después.

---

## Sección 2 — Alcance

Los dos bloques son obligatorios:

```markdown
## Alcance

**Incluye:**

- Elemento concreto uno.
- Elemento concreto dos.

**Fuera de alcance:**

- Algo que podría hacerse en otra spec.
- Algo mencionado durante la conversación que se decidió aplazar.
```

Registrar lo excluido evita incorporarlo por accidente durante la implementación.

---

## Sección 3 — Modelo de datos

Describe las estructuras concretas que aparecen o cambian. Usa nombres y código reales, no pseudocódigo abstracto.

```markdown
## Modelo de datos

\`\`\`js
// Estado del juego
const state = {
  level: 1,
  score: 0,
  highScores: [/* { score, level, date } */],
};
\`\`\`

Convenciones:

- Coordenadas: origen arriba a la izquierda.
- Velocidades en píxeles por fotograma.
```

Si no hay datos nuevos, indícalo expresamente: _«Esta funcionalidad no introduce estructuras de datos nuevas. Reutiliza el modelo de la SPEC 01.»_

---

## Sección 4 — Plan de implementación

Usa pasos numerados. Cada paso debe dejar el sistema funcional y ejecutable.

```markdown
## Plan de implementación

1. Crear el archivo X con una estructura mínima.
2. Implementar la función A en X. Prueba manual: ejecutar Y y observar Z.
3. Conectar X con el módulo W existente.
```

- Cada paso debe poder confirmarse por separado.
- Divide cualquier paso que requiera más de 30–50 líneas de código.
- El último paso no debe ser «probar todo»; para eso están los criterios de aceptación.

---

## Sección 5 — Criterios de aceptación

Usa una lista booleana: cada punto debe poder responderse con sí o no.

```markdown
## Criterios de aceptación

- [ ] El juego carga sin errores en la consola.
- [ ] Romper un bloque añade exactamente 10 puntos.
- [ ] Recargar la página conserva las puntuaciones máximas.
```

Evita afirmaciones subjetivas como «funciona bien», «buena experiencia» o «sin errores». Prefiere resultados verificables como «Pulsar Escape pausa el juego y muestra el menú».

---

## Sección 6 — Decisiones tomadas y descartadas

Registra qué se consideró, no solo qué se eligió, y añade una razón breve.

```markdown
## Decisiones

- **Sí:** `localStorage` para persistencia; cabe en menos de 5 MB y no requiere consultas.
- **No:** IndexedDB; añade complejidad innecesaria en este caso.
- **Sí:** clave versionada (`save:v1`) para permitir migraciones futuras.
- **No:** sincronización en la nube; pertenecería a otra spec.
```

---

## Sección 7 — Riesgos identificados (opcional)

Inclúyela solo para riesgos poco evidentes:

```markdown
## Riesgos

| Riesgo                                      | Mitigación                                                        |
| ------------------------------------------- | ----------------------------------------------------------------- |
| `localStorage` desactivado en modo privado  | Usar memoria; el juego funciona, pero no conserva los datos.      |
| Esquema futuro incompatible                 | Incluir `:v1` en la clave y documentar la migración.               |
```

---

## Sección final — Qué no incluye esta spec

Repite al final lo que no se hará. Es deliberado: sirve de recordatorio a quien solo lea las últimas líneas.

```markdown
## Qué no incluye esta spec

- Editor visual.
- Multijugador.
- Versión móvil.

Cada elemento, si llega a realizarse, tendrá su propia spec.
```

---

## Reglas globales

- **Una idea por frase.** Divide las frases con demasiadas cláusulas.
- **Nombres concretos.** Escribe `src/levels.js`, no «el módulo de niveles»; indica el valor exacto de cada clave.
- **Sin TODO.** Un TODO significa que falta una decisión; resuélvela o regístrala como pendiente con su motivo.
- **Sin código ejecutable largo.** Se permiten fragmentos breves para estructuras de datos, no funciones completas.
- **Markdown estándar.** Debe renderizarse correctamente en GitHub.
