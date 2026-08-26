# SPEC 01 — Cuatro fantasmas con estrategias diferenciadas

> **Estado:** Implementado
> **Depende de:** Ninguna
> **Fecha:** 2026-08-25
> **Objetivo:** Incorporar cuatro fantasmas clásicos simplificados con salidas escalonadas y estrategias de persecución diferenciadas.

## Alcance

**Incluye:**

- Cuatro fantasmas identificados como `blinky`, `pinky`, `inky` y `clyde`.
- Los colores clásicos rojo, rosa, cian y naranja asociados por identidad, no por índice.
- Posiciones de espera consecutivas entre `(12, 14)` y `(15, 14)`.
- Liberación de Blinky al comenzar y de los demás cada 90 fotogramas.
- Una ruta fija para abandonar el recinto antes de activar la estrategia individual.
- Un objetivo de movimiento distinto para cada fantasma.
- Distancia Manhattan y una prioridad estable para resolver empates.
- Reinicio de posiciones, fases y calendario después de perder una vida.
- Comprobación de sintaxis y verificación manual en el navegador.

**Fuera de alcance:**

- Reproducir de forma exacta todos los modos y errores de la IA del Pac-Man original.
- Modos globales de dispersión, persecución o fantasma vulnerable.
- Píldoras de poder y la posibilidad de comer fantasmas.
- Velocidades diferentes según la personalidad.
- Mostrar nombres o explicaciones de las personalidades en el HUD.
- Persistencia de estado entre partidas o recargas.
- Incorporar un framework o una infraestructura de pruebas automatizadas.

## Modelo de datos

`src/js/maze.js` ampliará la configuración de posiciones e incorporará la ruta de salida:

```js
const GHOST_STARTS = [
  { x: 12, y: 14, kind: 'blinky', releaseDelay: 0 },
  { x: 13, y: 14, kind: 'pinky', releaseDelay: 90 },
  { x: 14, y: 14, kind: 'inky', releaseDelay: 180 },
  { x: 15, y: 14, kind: 'clyde', releaseDelay: 270 },
];

const GHOST_EXIT_PATH = [
  { x: 13, y: 14 },
  { x: 13, y: 13 },
  { x: 13, y: 12 },
  { x: 13, y: 11 },
];
```

`createGame()` añadirá el contador global y copiará el estado de liberación a cada fantasma:

```js
{
  ghostReleaseFrame: 0,
  ghosts: [
    {
      x,
      y,
      dir,
      speed,
      kind,
      releaseDelay,
      phase: 'waiting',
      exitWaypoint: 0,
    },
  ],
}
```

Convenciones:

- `ghostReleaseFrame` cuenta llamadas a `update()` desde cero mientras la partida está en estado `playing`.
- `phase` solo admite `waiting`, `exiting` y `active`.
- Un fantasma pasa de `waiting` a `exiting` cuando `ghostReleaseFrame >= releaseDelay`.
- Blinky comienza su salida en la primera actualización de la partida.
- `exitWaypoint` indica el siguiente punto de `GHOST_EXIT_PATH`; al completar la ruta, el fantasma pasa a `active`.
- Los fantasmas conservan `GHOST_SPEED` tanto durante la salida como durante su comportamiento activo.
- Las posiciones usadas para calcular objetivos se redondean a la celda más cercana.
- Una celda objetivo puede coincidir con una pared o quedar fuera del laberinto porque solo actúa como referencia geométrica.
- `src/js/render.js` asociará cada `kind` con su color clásico mediante `GHOST_COLORS`: Blinky rojo, Pinky rosa, Inky cian y Clyde naranja.

## Estrategias de movimiento

- **Blinky:** su objetivo es la celda actual redondeada de Pac-Man.
- **Pinky:** su objetivo está cuatro celdas por delante de Pac-Man según la dirección actual de este.
- **Inky:** toma la celda situada dos pasos por delante de Pac-Man y prolonga una vez más el vector que va desde la posición redondeada de Blinky hasta esa celda; el objetivo resultante es `2 * adelantada - blinky` por cada eje.
- **Clyde:** si su distancia Manhattan hasta Pac-Man es mayor que ocho, apunta a la celda actual de Pac-Man; si es menor o igual que ocho, apunta a `(0, 30)`.
- Cada fantasma activo recalcula su dirección al quedar alineado con una celda.
- Se descarta el giro de 180 grados salvo cuando no exista otra salida transitable.
- Entre las salidas permitidas se elige la que minimiza la distancia Manhattan al objetivo.
- Los empates se resuelven siempre en este orden: arriba, izquierda, abajo y derecha.

## Plan de implementación

1. Ampliar `GHOST_STARTS` en `src/js/maze.js` con las cuatro identidades, posiciones y demoras; añadir y exportar `GHOST_EXIT_PATH`. Confirmar con `node --check src/js/maze.js`.
2. Extender `createGame()`, `moveGhost()` y `resetPositions()` en `src/js/game.js` con `ghostReleaseFrame`, las tres fases y el recorrido por los puntos de salida. Confirmar que iniciar y perder una vida restablecen el calendario sin alterar puntuación, puntos restantes ni vidas adicionales.
3. Sustituir la decisión binaria actual por el cálculo de objetivos de Blinky, Pinky, Inky y Clyde; aplicar distancia Manhattan, la prioridad fija y la prohibición existente de giro inverso. Confirmar con `node --check src/js/game.js`.
4. Cambiar `GHOST_COLORS` en `src/js/render.js` para resolver el color por `kind`, manteniendo sin cambios la geometría de dibujo y el HUD. Confirmar con `node --check src/js/render.js` y verificar la partida sirviendo `src/` en el navegador.

## Criterios de aceptación

- [ ] Una partida nueva contiene exactamente cuatro fantasmas con `kind` distintos: `blinky`, `pinky`, `inky` y `clyde`.
- [ ] Blinky, Pinky, Inky y Clyde se dibujan respectivamente en rojo, rosa, cian y naranja, independientemente del orden del arreglo.
- [ ] Los cuatro fantasmas esperan inicialmente en `(12, 14)`, `(13, 14)`, `(14, 14)` y `(15, 14)` en el mismo orden que sus identidades.
- [ ] Blinky comienza a salir en el fotograma 0; Pinky, Inky y Clyde comienzan en los fotogramas 90, 180 y 270.
- [ ] Un fantasma en espera permanece inmóvil hasta alcanzar su `releaseDelay`.
- [ ] Cada fantasma liberado recorre en orden `(13, 14)`, `(13, 13)`, `(13, 12)` y `(13, 11)` antes de activar su personalidad.
- [ ] Dos fantasmas pueden recorrer simultáneamente la ruta de salida si sus calendarios coinciden.
- [ ] Un fantasma en fase `exiting` aplica la misma regla de colisión con Pac-Man que uno en fase `active`.
- [ ] Blinky elige en cada celda alineada la salida permitida que minimiza su distancia Manhattan a la celda actual de Pac-Man.
- [ ] Pinky calcula su objetivo exactamente cuatro celdas por delante de Pac-Man.
- [ ] Inky calcula su objetivo duplicando desde Blinky el vector hacia la celda situada dos pasos por delante de Pac-Man.
- [ ] Clyde persigue a Pac-Man a más de ocho celdas Manhattan y apunta a `(0, 30)` a ocho celdas o menos.
- [ ] Ante objetivos ubicados en paredes o fuera del tablero, los fantasmas siguen comparando únicamente las salidas transitables por distancia Manhattan.
- [ ] Un empate de distancia se resuelve en el orden arriba, izquierda, abajo y derecha.
- [ ] Ningún fantasma gira 180 grados mientras tenga otra salida transitable.
- [ ] Perder una vida devuelve los cuatro fantasmas a sus posiciones iniciales con `ghostReleaseFrame` en cero y reinicia sus fases y puntos de ruta.
- [ ] La velocidad de los cuatro fantasmas, las vidas, la puntuación, los puntos y las condiciones de victoria y derrota conservan su comportamiento previo.
- [ ] `node --check` finaliza sin errores para `src/js/maze.js`, `src/js/game.js` y `src/js/render.js`.
- [ ] La partida carga sin errores en la consola y permite observar las cuatro salidas y estrategias diferenciadas.

## Decisiones

- **Sí:** personalidades clásicas simplificadas; ofrecen cuatro conductas reconocibles sin reproducir toda la máquina de estados original.
- **No:** personalidades clásicas totalmente fieles; ampliarían el alcance con modos globales y excepciones adicionales.
- **Sí:** Blinky persigue directamente en todo momento; cumple el papel de perseguidor agresivo sin modificar su velocidad.
- **No:** búsqueda de ruta completa; la elección local por distancia mantiene la arquitectura actual.
- **Sí:** Pinky anticipa cuatro celdas, Inky usa el doble vector clásico y Clyde se retira a ocho celdas o menos; cada identidad obtiene un objetivo inequívoco.
- **Sí:** salida escalonada cada 90 fotogramas; mantiene el movimiento y el calendario dentro del modelo por fotograma existente.
- **No:** tiempo real en milisegundos; exigiría cambiar el contrato actual del bucle de juego.
- **Sí:** ruta fija por la columna 13; garantiza que una estrategia orientada hacia Pac-Man no deje al fantasma dentro del recinto.
- **No:** activar la IA dentro del recinto; no garantiza que el fantasma busque la puerta.
- **Sí:** prioridad fija arriba, izquierda, abajo y derecha; hace reproducibles las decisiones empatadas.
- **No:** desempate aleatorio; impediría comprobar una misma trayectoria de forma repetible.
- **Sí:** colores asociados por `kind`; evita depender del índice del fantasma para comunicar su identidad.
- **No:** nombres visibles en el HUD; los cuatro colores son suficientes para esta spec.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Los 90 fotogramas no equivalen a 1.5 segundos reales si el navegador no actualiza a 60 FPS. | Documentar que el intervalo pertenece al modelo por fotograma existente y verificarlo a 60 FPS. |
| Varios fantasmas pueden ocupar visualmente la misma celda durante la salida. | Permitir el solapamiento deliberadamente y no introducir colisiones entre fantasmas. |
| Un objetivo situado en una pared o fuera del tablero puede producir rutas poco intuitivas. | Tratarlo solo como referencia geométrica y elegir siempre entre movimientos transitables. |
| Cambiar el orden de los fantasmas podría intercambiar sus colores. | Resolver el color mediante `kind` en lugar del índice del arreglo. |
| Un error al reiniciar la fase podría dejar fantasmas inmóviles o activos antes de tiempo. | Restablecer contador, fase y punto de ruta junto con las posiciones en `resetPositions()`. |

## Qué no incluye esta spec

- IA arcade exacta con ciclos de dispersión y persecución.
- Fantasmas vulnerables, comestibles o con retorno visual al recinto.
- Píldoras de poder.
- Diferencias de velocidad entre fantasmas.
- Persistencia o configuración por el usuario.
- Nombres de fantasmas en pantalla.
- Pruebas automatizadas.

Cada elemento, si llega a realizarse, tendrá su propia spec.
