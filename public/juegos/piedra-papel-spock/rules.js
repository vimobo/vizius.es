// Cada jugada y las dos a las que gana.
;(function (root) {
  const BEATS = {
    rock: ['scissors', 'lizard'],
    paper: ['rock', 'spock'],
    scissors: ['paper', 'lizard'],
    lizard: ['spock', 'paper'],
    spock: ['scissors', 'rock'],
  }

  /** 'win', 'lose' o 'draw', visto desde la primera jugada. */
  function duel(mine, theirs) {
    if (BEATS[mine].includes(theirs)) return 'win'
    return BEATS[theirs].includes(mine) ? 'lose' : 'draw'
  }

  root.spock = { MOVES: Object.keys(BEATS), BEATS, duel }
})(globalThis)
