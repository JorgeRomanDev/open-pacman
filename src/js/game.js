// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS, GHOST_EXIT_PATH.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.0625; // 1/16 celda/frame -> alinea cada 16 frames
const GHOST_SPEED = 0.05;    // 1/20 celda/frame
const FRIGHTENED_SPEED = 0.025; // 1/40 celda/frame
const EATEN_SPEED = 0.1;     // 1/10 celda/frame
const GHOST_EAT_SCORES = [ 200, 400, 800, 1600 ];

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  for ( const row of grid ) for ( const v of row ) if ( v === 2 || v === 4 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    powerFramesRemaining: 0,
    ghostEatStreak: 0,
    ghostReleaseFrame: 0,
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      releaseDelay: g.releaseDelay,
      phase: 'waiting',
      mode: 'normal',
      exitWaypoint: 0,
      skipDecision: false,
    } ) ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function activatePowerPellet( game ) {
  game.powerFramesRemaining = 360;
  game.ghostEatStreak = 0;

  game.ghosts.forEach( ( g ) => {
    if ( g.phase !== 'active' && g.phase !== 'exiting' ) return;

    g.mode = 'frightened';
    g.speed = FRIGHTENED_SPEED;

    const opposite = OPPOSITE[ g.dir ];
    const onCell = aligned( g.x ) && aligned( g.y );
    if ( opposite && ( !onCell || canMove( game.grid, g.x, g.y, opposite, 'ghost' ) ) ) {
      g.dir = opposite;
      // Evita que la decisión de esta misma actualización anule la inversión.
      g.skipDecision = onCell;
    }
  } );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer dot o power pellet.
    const tile = grid[ p.y ][ p.x ];
    if ( tile === 2 || tile === 4 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += tile === 4 ? 50 : 10;
      game.dotsRemaining--;
      if ( tile === 4 ) activatePowerPellet( game );
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

function decideGhost( game, g ) {
  const grid = game.grid;
  const p = game.pacman;
  const px = Math.round( p.x );
  const py = Math.round( p.y );
  let targetX = px;
  let targetY = py;

  if ( g.kind === 'pinky' ) {
    targetX += DIRS[ p.dir ].x * 4;
    targetY += DIRS[ p.dir ].y * 4;
  } else if ( g.kind === 'inky' ) {
    const blinky = game.ghosts.find( ( ghost ) => ghost.kind === 'blinky' );
    const aheadX = px + DIRS[ p.dir ].x * 2;
    const aheadY = py + DIRS[ p.dir ].y * 2;
    targetX = aheadX * 2 - Math.round( blinky.x );
    targetY = aheadY * 2 - Math.round( blinky.y );
  } else if ( g.kind === 'clyde' ) {
    const distance = Math.abs( Math.round( g.x ) - px ) + Math.abs( Math.round( g.y ) - py );
    if ( distance <= 8 ) {
      targetX = 0;
      targetY = 30;
    }
  }

  const priority = [ 'up', 'left', 'down', 'right' ];
  const traversable = priority.filter( ( dir ) => canMove( grid, g.x, g.y, dir, 'ghost' ) );
  const forward = traversable.filter( ( dir ) => dir !== OPPOSITE[ g.dir ] );
  const choices = forward.length ? forward : traversable;
  let best = choices[ 0 ];
  let bestDist = Infinity;

  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const nx = g.x + d.x;
    const ny = g.y + d.y;
    const distance = Math.abs( nx - targetX ) + Math.abs( ny - targetY );
    if ( distance < bestDist ) {
      bestDist = distance;
      best = dir;
    }
  }

  g.dir = best;
}

function decideFrightened( game, g ) {
  const grid = game.grid;
  const p = game.pacman;
  const priority = [ 'up', 'left', 'down', 'right' ];
  const traversable = priority.filter( ( dir ) => canMove( grid, g.x, g.y, dir, 'ghost' ) );
  const forward = traversable.filter( ( dir ) => dir !== OPPOSITE[ g.dir ] );
  const choices = forward.length ? forward : traversable;
  let best = choices[ 0 ];
  let bestDist = -Infinity;

  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const nx = g.x + d.x;
    const ny = g.y + d.y;
    const distance = Math.abs( nx - p.x ) + Math.abs( ny - p.y );
    if ( distance > bestDist ) {
      bestDist = distance;
      best = dir;
    }
  }

  g.dir = best;
}

function returnNeighbor( grid, x, y, dir ) {
  const d = DIRS[ dir ];
  let nx = x + d.x;
  const ny = y + d.y;

  if ( ny === TUNNEL_ROW ) {
    if ( nx < 0 ) nx = grid[ 0 ].length - 1;
    else if ( nx >= grid[ 0 ].length ) nx = 0;
  }

  if ( isWall( grid, nx, ny, 'ghost' ) ) return null;
  return { x: nx, y: ny };
}

function decideReturning( game, g, target ) {
  const priority = [ 'up', 'left', 'down', 'right' ];
  const queue = [ { x: g.x, y: g.y, firstDir: null } ];
  const visited = new Set( [ g.x + ',' + g.y ] );

  for ( let i = 0; i < queue.length; i++ ) {
    const current = queue[ i ];
    for ( const dir of priority ) {
      const next = returnNeighbor( game.grid, current.x, current.y, dir );
      if ( !next ) continue;

      const key = next.x + ',' + next.y;
      if ( visited.has( key ) ) continue;
      const firstDir = current.firstDir || dir;
      if ( next.x === target.x && next.y === target.y ) return firstDir;

      visited.add( key );
      queue.push( { x: next.x, y: next.y, firstDir } );
    }
  }

  return null;
}

function moveGhostForward( g ) {
  const d = DIRS[ g.dir ];
  let step = g.speed;

  if ( g.mode === 'eaten' ) {
    const value = d.x ? g.x : g.y;
    const boundary = d.x + d.y > 0
      ? Math.floor( value + 1e-3 ) + 1
      : Math.ceil( value - 1e-3 ) - 1;
    step = Math.min( step, Math.abs( boundary - value ) );
  }

  g.x += d.x * step;
  g.y += d.y * step;
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( g.phase === 'waiting' ) {
    if ( game.ghostReleaseFrame < g.releaseDelay ) return;
    g.phase = 'exiting';
    if ( game.powerFramesRemaining > 0 ) {
      g.mode = 'frightened';
      g.speed = FRIGHTENED_SPEED;
    }
  }

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );
    const skipDecision = g.skipDecision;
    g.skipDecision = false;

    if ( g.phase === 'returning' ) {
      const target = GHOST_STARTS.find( ( start ) => start.kind === g.kind );
      if ( g.x === target.x && g.y === target.y ) {
        g.mode = 'normal';
        g.phase = 'exiting';
        g.speed = GHOST_SPEED;
        g.exitWaypoint = 0;
      } else {
        const returnDir = decideReturning( game, g, target );
        if ( !returnDir ) return;
        g.dir = returnDir;
      }
    }

    if ( g.phase === 'exiting' && !skipDecision ) {
      let target = GHOST_EXIT_PATH[ g.exitWaypoint ];
      if ( g.x === target.x && g.y === target.y ) {
        g.exitWaypoint++;
        if ( g.exitWaypoint === GHOST_EXIT_PATH.length ) {
          g.phase = 'active';
        } else {
          target = GHOST_EXIT_PATH[ g.exitWaypoint ];
        }
      }

      if ( g.phase === 'exiting' ) {
        if ( g.x < target.x ) g.dir = 'right';
        else if ( g.x > target.x ) g.dir = 'left';
        else if ( g.y < target.y ) g.dir = 'down';
        else if ( g.y > target.y ) g.dir = 'up';
      }
    }

    if ( g.phase === 'active' && !skipDecision ) {
      if ( g.mode === 'frightened' ) decideFrightened( game, g );
      else decideGhost( game, g );
    }
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  moveGhostForward( g );
  wrapTunnel( g, width );
}

function resetPositions( game ) {
  const p = game.pacman;
  game.powerFramesRemaining = 0;
  game.ghostEatStreak = 0;
  game.ghostReleaseFrame = 0;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.speed = GHOST_SPEED;
    g.phase = 'waiting';
    g.mode = 'normal';
    g.exitWaypoint = 0;
    g.skipDecision = false;
  } );
}

function updatePowerMode( game ) {
  if ( game.powerFramesRemaining <= 0 ) return;

  game.powerFramesRemaining--;
  if ( game.powerFramesRemaining > 0 ) return;

  game.ghosts.forEach( ( g ) => {
    if ( g.mode !== 'frightened' ) return;
    g.mode = 'normal';
    g.speed = GHOST_SPEED;
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

function update( game ) {
  movePacman( game );
  game.ghosts.forEach( ( g ) => moveGhost( game, g ) );
  game.ghostReleaseFrame++;

  for ( const g of game.ghosts ) {
    if ( !collides( game.pacman, g ) ) continue;
    if ( g.mode === 'eaten' ) continue;

    if ( g.mode === 'frightened' ) {
      const scoreIndex = Math.min( game.ghostEatStreak, GHOST_EAT_SCORES.length - 1 );
      game.score += GHOST_EAT_SCORES[ scoreIndex ];
      game.ghostEatStreak++;
      g.mode = 'eaten';
      g.phase = 'returning';
      g.speed = EATEN_SPEED;
      g.skipDecision = false;
      continue;
    }

    game.lives--;
    if ( game.lives <= 0 ) {
      game.state = 'lost';
      return;
    }
    resetPositions( game );
    break;
  }

  updatePowerMode( game );
  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
