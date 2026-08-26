# SPEC 02 — Píldoras de poder y fantasmas vulnerables

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-08-25
> **Objetivo:** Incorporar cuatro píldoras de poder que permitan a Pac-Man volver vulnerables y comer a los fantasmas temporalmente.

## Alcance

**Incluye:**

- Cuatro píldoras de poder en las posiciones clásicas `(1, 3)`, `(26, 3)`, `(1, 23)` y `(26, 23)`.
- Sustitución de los puntos normales de esas cuatro celdas por píldoras de poder.
- Un efecto de vulnerabilidad global de 360 fotogramas.
- Inversión inmediata de dirección para los fantasmas activos o saliendo al activar el efecto.
- Movimiento de huida determinista para los fantasmas vulnerables.
- Puntuación de 50 puntos por píldora y una cadena de 200, 400, 800 y 1600 puntos por fantasmas sucesivos.
- Retorno de los fantasmas comidos al recinto como ojos mediante una ruta mínima.
- Salida inmediata y peligrosa del fantasma al completar su retorno al recinto.
- Color azul durante la vulnerabilidad y parpadeo azul y blanco cerca de su final.
- Reinicio del efecto al consumir otra píldora de poder.
- Finalización del efecto y reinicio de los fantasmas al perder una vida, sin restaurar consumibles.
- Comprobación de sintaxis y verificación manual en el navegador.

**Fuera de alcance:**

- Reproducir exactamente la tabla de duraciones o velocidades por nivel del Pac-Man original.
- Añadir niveles o aumentar la dificultad después de ganar.
- Persistir el tablero, la puntuación o el efecto entre recargas.
- Incorporar sonidos para la píldora, la vulnerabilidad o los fantasmas comidos.
- Mostrar en el tablero el valor obtenido por cada fantasma.
- Incorporar un framework o una infraestructura de pruebas automatizadas.

## Modelo de datos

`src/js/maze.js` representará cada píldora con el carácter `o` en `MAZE_STR`. `parseTile()` traducirá ese carácter al valor numérico `4`:

```js
// Valores de game.grid
// 0: vacío transitable
// 1: pared
// 2: punto
// 3: puerta del recinto
// 4: píldora de poder
```

Las cuatro celdas con valor `4` reemplazarán las celdas con valor `2` situadas en `(1, 3)`, `(26, 3)`, `(1, 23)` y `(26, 23)`. Tanto los puntos como las píldoras se incluirán en `dotsRemaining` y serán necesarios para ganar.

`createGame()` ampliará el estado de la partida:

```js
{
  powerFramesRemaining: 0,
  ghostEatStreak: 0,
  ghosts: [
    {
      phase: 'waiting',
      mode: 'normal',
    },
  ],
}
```

Convenciones:

- `powerFramesRemaining` contiene los fotogramas de vulnerabilidad pendientes y solo admite enteros entre `0` y `360`.
- El fotograma en el que se consume la píldora cuenta como el primero de los 360 fotogramas del efecto.
- `ghostEatStreak` contiene la cantidad de fantasmas comidos desde la última activación y selecciona en orden los valores `200`, `400`, `800` y `1600`.
- Consumir una píldora asigna `360` a `powerFramesRemaining` y reinicia `ghostEatStreak` a `0`, incluso cuando ya había un efecto activo.
- `mode` solo admite `normal`, `frightened` y `eaten`.
- `phase` conserva `waiting`, `exiting` y `active`, y añade `returning` para el recorrido de vuelta al recinto.
- Un fantasma `frightened` usa velocidad `0.025`; un fantasma `eaten` usa velocidad `0.1`; un fantasma `normal` conserva `GHOST_SPEED`.
- Los fantasmas `active` y `exiting` pasan a `frightened` al consumir una píldora. Los fantasmas `waiting` permanecen inmóviles y pasan a `frightened` al comenzar su salida si todavía queda tiempo de efecto.
- Los fantasmas `eaten` no cambian de modo al consumir una píldora.
- Al llegar a su posición de `GHOST_STARTS`, un fantasma `eaten` cambia a `normal` y `exiting`, reinicia `exitWaypoint` y sale inmediatamente aunque el efecto global continúe.
- Cuando `powerFramesRemaining` llega a cero, cada fantasma que todavía esté `frightened` vuelve a `normal` sin cambiar su fase ni invertir su dirección.
- Perder una vida asigna cero a `powerFramesRemaining` y `ghostEatStreak`, además de aplicar el reinicio de posiciones existente.
- Una partida nueva restaura las cuatro píldoras porque `createGame()` vuelve a copiar `MAZE`.

## Reglas de movimiento y colisión

- Al activar una píldora, cada fantasma `active` o `exiting` invierte una vez su dirección si la dirección opuesta es transitable.
- Un fantasma `frightened` en fase `exiting` conserva la ruta fija `GHOST_EXIT_PATH` después de la inversión inicial.
- Un fantasma `frightened` en fase `active` y alineado con una celda elige, entre las salidas transitables que no invierten su dirección, la que maximiza su distancia Manhattan a Pac-Man.
- Si un fantasma `frightened` solo puede continuar mediante un giro de 180 grados, se permite ese giro.
- Los empates del movimiento vulnerable se resuelven en el orden arriba, izquierda, abajo y derecha.
- Un fantasma comido cambia a `eaten` y `returning`; deja de dibujar su cuerpo y conserva únicamente sus ojos.
- Un fantasma `returning` recalcula al quedar alineado una ruta mínima mediante búsqueda en anchura hasta su posición original en `GHOST_STARTS`.
- La búsqueda de retorno usa las reglas transitables de los fantasmas, incluida la puerta del recinto y el túnel.
- Las rutas mínimas empatadas se resuelven explorando vecinos en el orden arriba, izquierda, abajo y derecha.
- Colisionar con un fantasma `frightened` lo come y concede el siguiente valor de la cadena.
- Colisionar con un fantasma `eaten` no tiene efecto.
- Colisionar con un fantasma `normal` conserva la pérdida de vida existente.
- Si varios fantasmas vulnerables coinciden con Pac-Man en una misma actualización, se comen todos en el orden del arreglo y reciben valores sucesivos de la cadena.
- La comprobación mantiene el orden actual del arreglo; si aparece un fantasma normal coincidente, se aplica la pérdida de vida y se detiene el procesamiento de colisiones de esa actualización.

## Renderizado

- `src/js/render.js` dibujará cada celda `4` con `DOT_COLOR` y radio de 6 píxeles.
- Los puntos normales conservarán su radio de 2.5 píxeles.
- Un fantasma `frightened` se dibujará azul mientras queden más de 120 fotogramas.
- Durante los últimos 120 fotogramas, su cuerpo alternará entre azul y blanco cada 15 fotogramas.
- Un fantasma `eaten` dibujará los ojos existentes sin el cuerpo de color.
- Los fantasmas `normal` conservarán el color asociado a su `kind`.

## Plan de implementación

1. Sustituir los cuatro puntos elegidos por `o` en `MAZE_STR` y ampliar `parseTile()` en `src/js/maze.js` para producir el valor `4`. Confirmar las cuatro coordenadas y la sintaxis con `node --check src/js/maze.js`.
2. Ampliar `createGame()` y el consumo de celdas en `src/js/game.js` con `powerFramesRemaining`, `ghostEatStreak`, el conteo conjunto de puntos y píldoras, los 50 puntos y la activación de 360 fotogramas. Confirmar con `node --check src/js/game.js`.
3. Añadir `mode` a los fantasmas y conectar la activación, inversión, velocidad, huida determinista, expiración y reinicio al perder una vida. Confirmar que las fases de salida existentes siguen funcionando con y sin efecto activo.
4. Extender las colisiones para puntuar y cambiar los fantasmas vulnerables a `eaten`, ignorar los ojos y conservar el daño de los fantasmas normales. Confirmar la cadena completa y las colisiones múltiples.
5. Implementar el retorno `returning` mediante búsqueda en anchura hasta la posición inicial de cada fantasma y conectar su salida inmediata como `normal`. Confirmar retornos desde distintas zonas y a través de la puerta con `node --check src/js/game.js`.
6. Ampliar `src/js/render.js` para dibujar las píldoras, los colores vulnerable y de aviso, y los ojos sin cuerpo durante el retorno. Confirmar con `node --check src/js/render.js`.
7. Servir `src/` en el navegador y verificar una partida nueva, las cuatro activaciones, la pérdida de una vida, el retorno de cada fantasma y la condición de victoria sin errores en la consola.

## Criterios de aceptación

- [ ] Una partida nueva contiene exactamente cuatro celdas `4` en `(1, 3)`, `(26, 3)`, `(1, 23)` y `(26, 23)`.
- [ ] Cada píldora sustituye un punto normal y se dibuja con `DOT_COLOR` y radio de 6 píxeles.
- [ ] Consumir una píldora elimina su celda, reduce `dotsRemaining` en uno y añade exactamente 50 puntos.
- [ ] Los puntos y las píldoras pendientes cuentan para la condición de victoria.
- [ ] Consumir una píldora activa exactamente 360 actualizaciones de vulnerabilidad, incluida la actualización de consumo.
- [ ] Consumir otra píldora durante el efecto restablece la duración a 360 fotogramas y reinicia la cadena de puntuación.
- [ ] Cada fantasma `active` o `exiting` invierte una vez su dirección transitable al activarse el efecto.
- [ ] Un fantasma `waiting` permanece inmóvil y comienza su salida como vulnerable si queda tiempo de efecto al alcanzar su `releaseDelay`.
- [ ] Un fantasma vulnerable en fase `exiting` completa `GHOST_EXIT_PATH` antes de aplicar la huida.
- [ ] Un fantasma vulnerable se mueve a velocidad `0.025` y maximiza en cada decisión su distancia Manhattan a Pac-Man.
- [ ] Los empates de huida se resuelven en el orden arriba, izquierda, abajo y derecha.
- [ ] Los fantasmas vulnerables se dibujan azules antes de los últimos 120 fotogramas.
- [ ] Durante los últimos 120 fotogramas, los fantasmas vulnerables alternan azul y blanco cada 15 fotogramas.
- [ ] Al terminar el efecto, los fantasmas vulnerables recuperan su modo normal, velocidad y color sin cambiar de fase.
- [ ] Los primeros cuatro fantasmas comidos después de cada activación conceden exactamente 200, 400, 800 y 1600 puntos.
- [ ] Varios fantasmas vulnerables coincidentes se comen en el orden del arreglo durante la misma actualización y avanzan la cadena por cada fantasma.
- [ ] Un fantasma comido se dibuja únicamente como ojos, se mueve a velocidad `0.1` y no daña a Pac-Man.
- [ ] Los ojos alcanzan su posición original mediante una ruta mínima que puede atravesar la puerta del recinto.
- [ ] Dos rutas mínimas empatadas se resuelven con prioridad arriba, izquierda, abajo y derecha.
- [ ] Al llegar a su posición inicial, el fantasma sale inmediatamente como peligroso y no repite su `releaseDelay`.
- [ ] Un fantasma que acaba de regresar permanece normal aunque todavía quede tiempo del efecto que causó su retorno.
- [ ] Perder una vida termina la vulnerabilidad y reinicia posiciones, fases, modos y cadena sin restaurar puntos ni píldoras consumidos.
- [ ] Crear una partida nueva restaura las cuatro píldoras sin usar persistencia del navegador.
- [ ] La puntuación de los puntos normales, las vidas y las condiciones existentes de victoria y derrota conservan su comportamiento.
- [ ] `node --check` finaliza sin errores para `src/js/maze.js`, `src/js/game.js` y `src/js/render.js`.
- [ ] La partida carga sin errores en la consola y permite observar activación, aviso, consumo, retorno y reactivación de los cuatro fantasmas.

## Decisiones

- **Sí:** posiciones clásicas `(1, 3)`, `(26, 3)`, `(1, 23)` y `(26, 23)`; sustituyen cuatro puntos sin alterar la geometría del laberinto.
- **Sí:** valor de casilla `4`; mantiene los consumibles dentro de `game.grid` y permite que reiniciar la partida restaure el tablero desde `MAZE`.
- **No:** arreglo separado de píldoras; duplicaría el estado espacial que ya representa la cuadrícula.
- **Sí:** duración de 360 fotogramas; equivale aproximadamente a seis segundos a 60 FPS y respeta el modelo temporal existente.
- **No:** duración en milisegundos; exigiría cambiar el contrato actual del bucle.
- **Sí:** una nueva píldora reinicia duración y cadena; cada activación produce un ciclo de puntuación independiente.
- **No:** acumular duraciones; podría prolongar el efecto indefinidamente y se aleja del comportamiento elegido.
- **Sí:** puntuación clásica de 50 y 200, 400, 800, 1600; recompensa comer varios fantasmas durante una activación.
- **Sí:** huida determinista por distancia Manhattan; reutiliza el criterio geométrico existente y permite reproducir pruebas.
- **No:** movimiento vulnerable aleatorio; dificultaría verificar trayectorias y colisiones.
- **Sí:** velocidades `0.025` y `0.1`; ambas vuelven exactamente a límites de celda y respetan la lógica de alineación.
- **Sí:** retorno BFS como ojos; garantiza una ruta mínima al recinto desde cualquier celda transitable.
- **No:** apuntar localmente al recinto; la heurística Manhattan no garantiza alcanzar la puerta.
- **Sí:** salida inmediata y peligrosa después del retorno; evita repetir la demora inicial y diferencia al fantasma recuperado del resto de vulnerables.
- **Sí:** inversión inmediata al activar el efecto; comunica el cambio de estado mediante el movimiento además del color.
- **Sí:** los fantasmas vulnerables que están saliendo conservan `GHOST_EXIT_PATH`; evita que la huida los deje vagando dentro del recinto.
- **Sí:** prioridad arriba, izquierda, abajo y derecha para huida y retorno; conserva el desempate determinista de la SPEC 01.
- **Sí:** píldora fija de radio 6; se distingue de los puntos sin añadir otra animación.
- **Sí:** parpadeo azul y blanco en los últimos 120 fotogramas; avisa de forma visible antes de terminar el efecto.
- **No:** persistencia; cada recarga crea una partida nueva con el tablero original.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Las velocidades nuevas pueden dejar actores desalineados si se cambian en mitad de una celda. | Invertir o cambiar el modo sin alterar la posición y usar velocidades que dividen exactamente una celda. |
| Una búsqueda de retorno que ignore el túnel o la puerta puede declarar inaccesible el recinto. | Aplicar en BFS las mismas reglas transitables y de envoltura usadas por los fantasmas. |
| El fantasma recuperado podría volver a ser vulnerable por el temporizador que sigue activo. | Cambiarlo explícitamente a `normal` al llegar y aplicar vulnerabilidad solo en una nueva activación o al salir por primera vez desde `waiting`. |
| El orden entre consumo de píldora y colisión puede hacer que Pac-Man pierda una vida en la misma celda. | Mantener el consumo antes de comprobar colisiones, como ocurre con los puntos en el flujo actual. |
| El contador de victoria puede terminar la partida antes de consumir las píldoras. | Contar valores `2` y `4` al crear la partida y reducir el mismo `dotsRemaining` al consumir cualquiera. |
| Un reinicio incompleto tras perder una vida puede dejar colores, velocidades o cadenas activas. | Restablecer temporizador, cadena, modos y fases dentro de `resetPositions()`. |

## Qué no incluye esta spec

- Duraciones, velocidades o puntuaciones distintas por nivel.
- IA vulnerable aleatoria o fidelidad completa a la máquina de estados arcade.
- Sonidos y textos flotantes de puntuación.
- Persistencia entre partidas o recargas.
- Niveles adicionales.
- Pruebas automatizadas.

Cada elemento, si llega a realizarse, tendrá su propia spec.
