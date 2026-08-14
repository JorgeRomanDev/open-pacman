---
name: spec-impl
description: Implementa una spec aprobada paso a paso. Úsala con una spec existente; valida su estado, prepara la rama y se detiene después de cada paso para revisar el diff.
disable-model-invocation: true
argument-hint: <NN-nombre-spec>
allowed-tools: Read, Glob, Grep, Edit, Write, AskUserQuestion, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(cat:*), Bash(ls:*)
---

# /spec-impl — Implementación de specs aprobadas

## Contexto de la sesión

Estado actual del repositorio:
!`git status --short`

Rama actual:
!`git branch --show-current`

Specs disponibles:
!`ls specs/ 2>/dev/null || echo "La carpeta specs/ no existe"`

Configuración para crear ramas:
!`cat specs/.spec-config.yml 2>/dev/null || echo "AutoCreateBranch: true (valor predeterminado; no existe el archivo de configuración)"`

---

Habla y genera el contenido elemental en español, salvo que el usuario pida expresamente otro idioma. Sigue estas cuatro fases en orden estricto y no avances si la anterior no terminó correctamente.

### Fase 1 — Identificar la spec

El argumento recibido es `$ARGUMENTS`.

Si está vacío:

- Muestra los archivos disponibles en `specs/`.
- Pide al usuario el nombre exacto.
- Detente y espera su respuesta.

Si tiene un valor:

- Busca en `specs/` el nombre completo (`01-mvp-arkanoid`), el número (`01`) o el slug (`mvp-arkanoid`).
- Si no hay coincidencia, muestra las specs disponibles y pide corregir el nombre.
- Si la encuentras, continúa a la fase 2.

### Fase 2 — Validar el estado

Lee la spec localizada. Busca la línea de estado cerca del inicio por su posición y significado, no solo por una etiqueta exacta como `**Estado:**` o `**Status:**`.

**Regla absoluta:** solo puedes continuar cuando el estado significa «Aprobado», independientemente del idioma.

Acepta como aprobados `Aprobado`, `Approved`, `Aprovado`, `Approuvé`, `Genehmigt`, `Approvato` y equivalentes inequívocos. Cualquier otro estado, como `Borrador`, `En revisión`, `Implementado` u `Obsoleto`, obliga a detenerse.

| Categoría                      | Ejemplos                              | Acción                              |
| ------------------------------ | ------------------------------------- | ----------------------------------- |
| Aprobado                       | `Aprobado`, `Approved`, `Aprovado`    | Continuar a la fase 3.              |
| Borrador                       | `Borrador`, `Draft`                   | Detenerse y mostrar el mensaje.     |
| En revisión                    | `En revisión`, `In review`            | Detenerse y mostrar el mensaje.     |
| Implementado                   | `Implementado`, `Implemented`         | Detenerse y mostrar el mensaje.     |
| Obsoleto                       | `Obsoleto`, `Obsolete`                | Detenerse y mostrar el mensaje.     |
| Ausente o desconocido          | Cualquier otro valor                  | Detenerse y explicar el formato.    |

Si dudas de si el valor significa «Aprobado», no supongas: detente y pide que el usuario lo aclare o use la forma canónica.

Mensaje obligatorio cuando el estado no está aprobado:

```text
No puedo implementar esta spec.

Estado actual: [ESTADO ENCONTRADO]
Solo trabajo con specs cuyo estado significa «Aprobado».

Para continuar hay dos opciones:
1. Si la spec está lista, ábrela y cambia manualmente su estado a «Aprobado».
   Ese cambio corresponde a una persona, no al agente.
2. Si todavía necesita trabajo, usa /spec [nombre] para retomarla.
```

No ofrezcas implementar de todos modos. Este bloqueo es intencionado.

### Fase 3 — Crear y activar la rama

Después de confirmar el estado aprobado:

1. **Comprueba primero el árbol de trabajo.** Si `git status --short` no está vacío, muestra los cambios y pregunta:

   ```text
   Hay cambios sin confirmar en el árbol de trabajo.
   Cambiar de rama los trasladaría. ¿Qué quieres hacer?
   1. Confirmarlos o guardarlos tú y volver a ejecutar el comando (recomendado).
   2. Continuar; los cambios pasarán a la rama nueva.
   ```

   Espera la respuesta. No hagas `stash` ni commit por el usuario salvo petición expresa. Si el árbol está limpio, continúa sin mencionarlo.

2. Deriva la rama del nombre completo de la spec sin extensión: `spec-NN-slug`.

   - `01-mvp-arkanoid.md` produce `spec-01-mvp-arkanoid`.
   - `02-powerups.md` produce `spec-02-powerups`.

3. Lee `AutoCreateBranch` de la configuración. Si falta el archivo, el valor o no se reconoce, usa `true`. Solo un `false` explícito, sin importar mayúsculas, desactiva la creación automática.

4. Si `AutoCreateBranch` es `true`, continúa sin preguntar:

   - Si la rama no existe, créala con `git checkout -b spec-NN-slug`.
   - Si ya existe, actívala, revisa `git log --oneline`, explica qué pasos parecen completados y desde cuál propones continuar. Espera confirmación antes de programar.
   - Confirma siempre que `git checkout spec-NN-slug` terminó correctamente.

5. Si `AutoCreateBranch` es `false`, pregunta antes de tocar Git:

   ```text
   AutoCreateBranch vale false.
   ¿Creo y activo la rama spec-NN-slug? [s/N]
   ```

   Si responde sí, sigue el flujo anterior. Si responde no o deja la respuesta vacía, no crees la rama; indica que trabajarás en la rama actual y pide confirmación expresa antes de continuar.

6. Confirma el resultado:

   ```text
   Lista para implementar.

   Spec:   specs/NN-slug.md
   Rama:   spec-NN-slug (activa)
   Estado: Aprobado
   ```

   Muestra el valor real del estado y la rama actual si no se creó otra.

7. **Todavía no implementes.** Resume al usuario:

   - El objetivo indicado por `**Objetivo:**` o su equivalente.
   - La sección de alcance.
   - El plan de implementación numerado.
   - La lista de criterios de aceptación.

   Identifica las secciones por significado, no por la redacción exacta del encabezado.

### Fase 4 — Implementar paso a paso

Después del resumen, di:

```text
Implementaré la spec siguiendo exactamente su plan.
Me detendré después de cada paso para que puedas revisar el diff.

¿Empezamos con el paso 1?
```

Espera una confirmación expresa antes de empezar.

## Reglas de implementación

- **Nunca hagas commit automáticamente**, ni entre pasos ni al final. Solo hazlo si el usuario lo pide expresamente.
- Implementa lo acordado. Si algo parece mejorable, indícalo como observación, pero no cambies el alcance por sorpresa.
- Los cambios al acuerdo deben hacerse primero en la spec.

Ritmo obligatorio:

1. Implementa un solo paso del plan.
2. Resume los archivos modificados y el cambio realizado.
3. Di: «Paso N completado. Revisa el diff y dime si continúo con el paso N+1».
4. Espera confirmación.

Si aparece una ambigüedad que la spec no resuelve:

- Detente y descríbela exactamente.
- Presenta dos o tres opciones concretas.
- Espera la decisión del usuario; no improvises.

Si el usuario solicita algo fuera del alcance:

- Recuerda que está fuera de esta spec.
- Sugiere anotarlo para una spec posterior.
- No lo implementes en esta rama.

Al terminar el último paso, muestra:

```text
Todos los pasos del plan están implementados.

Siguiente paso: verificar uno por uno los criterios de aceptación.
Si todos se cumplen, cambia el estado de la spec a «Implementado» y realiza
el commit final antes de integrar la rama.
```

## Comportamiento esperado

```text
/spec-impl 01-mvp-arkanoid

  Fase 1 -> Encuentra specs/01-mvp-arkanoid.md.
  Fase 2 -> Lee «Aprobado» -> continúa.
  Fase 3 -> Crea o activa spec-01-mvp-arkanoid y muestra el resumen.
  Fase 4 -> Implementa paso a paso con pausas y termina recordando la verificación.

/spec-impl 02-powerups (estado: Borrador)

  Fase 1 -> Encuentra la spec.
  Fase 2 -> Lee «Borrador» -> se detiene sin crear rama ni tocar código.
```

`AutoCreateBranch` en `specs/.spec-config.yml` controla la creación de la rama. Su valor predeterminado es `true`; usa `false` para exigir confirmación.
