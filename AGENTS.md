# Guía del repositorio

## Ejecución y verificación

- Esta es una aplicación estática sin dependencias. No hay manifiesto de paquetes, compilación, pruebas automatizadas, linter, formateador ni comando oficial de ejecución.
- Sirve `src/` como raíz web para probarla manualmente. Por ejemplo: `python -m http.server 8000 --directory src`; después abre `http://localhost:8000`.
- Para comprobar la sintaxis de un archivo usa `node --check src/js/<archivo>.js`. Los cambios de jugabilidad o renderizado también requieren verificación en el navegador.

## Arquitectura

- `src/index.html` carga scripts clásicos en este orden obligatorio: `maze.js` -> `game.js` -> `render.js` -> `main.js`. Se comunican mediante globales de `window`; reordenarlos o convertir solo uno en módulo rompe el contrato.
- `maze.js` contiene el laberinto original de 28x31 y las posiciones iniciales. `game.js` gestiona el estado mutable y las reglas; `render.js` dibuja el estado en el canvas; `main.js` gestiona la entrada, las pantallas y el bucle de animación.
- `createGame()` copia `MAZE` en `game.grid`. Elimina los puntos de `game.grid`, nunca de `MAZE`, para que reiniciar restaure el tablero.
- La geometría está acoplada: la cuadrícula de 28x31, `TILE = 20`, el canvas de `560x620` y las dimensiones de `#game-wrap` deben mantenerse sincronizados.
- El movimiento usa celdas por fotograma, no tiempo transcurrido. Los actores solo giran o eligen dirección cuando están alineados con la cuadrícula; usa velocidades que vuelvan exactamente a los límites de celda o adapta también la lógica de alineación.
- `parseTile` traduce el laberinto así: `#` pared, `.` punto, espacio celda transitable y `-` puerta del recinto de fantasmas. Pac-Man no puede cruzar la casilla `3`; los fantasmas sí.

## Convenciones

- JavaScript sigue el espaciado existente (`fn( valor )`, `grid[ y ][ x ]`); ningún formateador lo aplica automáticamente.
- Para una funcionalidad grande, usa el flujo local `/spec` antes de programar. `/spec-impl` solo ejecuta specs aprobadas, puede crear una rama `spec-NN-slug` y se detiene después de cada paso para revisión; las reglas completas están en `.agents/skills/`.
- Habla con el usuario y redacta `AGENTS.md`, las skills, las specs y el contenido elemental del proyecto en español, salvo que el usuario pida expresamente otro idioma.
