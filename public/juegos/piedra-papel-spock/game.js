const { arcade, spock } = globalThis

const t = arcade.setup({
  es: {
    title: 'Piedra, papel, tijera, lagarto, Spock', you: 'Tú', machine: 'Máquina', draws: 'Empates',
    rock: 'Piedra', paper: 'Papel', scissors: 'Tijera', lizard: 'Lagarto', spock: 'Spock',
    help: 'Cada jugada gana a otras dos. Teclas 1 a 5 para jugar.', ready: 'Elige tu jugada.',
    win: '{mine} gana a {theirs}.', lose: '{theirs} gana a {mine}. Pierdes.', draw: 'Los dos habéis sacado {mine}. Empate.',
    beats: 'Gana a {a} y a {b}',
  },
  en: {
    title: 'Rock, paper, scissors, lizard, Spock', you: 'You', machine: 'Machine', draws: 'Draws',
    rock: 'Rock', paper: 'Paper', scissors: 'Scissors', lizard: 'Lizard', spock: 'Spock',
    help: 'Each move beats two others. Keys 1 to 5 to play.', ready: 'Choose your move.',
    win: '{mine} beats {theirs}.', lose: '{theirs} beats {mine}. You lose.', draw: 'You both played {mine}. Draw.',
    beats: 'Beats {a} and {b}',
  },
})

const ICONS = {
  rock: ['0000000000', '0001111000', '0011111110', '0111101111', '1111111011', '1101111111', '1111111111', '0111111110'],
  paper: ['0111111000', '0100001100', '0101101010', '0100001110', '0101111010', '0100000010', '0101111010', '0111111110'],
  scissors: ['1100000011', '0110000110', '0011001100', '0001111000', '0000110000', '0111111110', '1001001001', '0110000110'],
  lizard: ['0000011100', '0000111010', '0100111110', '1111110000', '0011111000', '0111100100', '1100000000', '0110000000'],
  spock: ['0110000110', '0110110110', '0110110110', '0110110110', '0111111110', '1111111110', '0111111100', '0011111000'],
}

const el = (id) => document.getElementById(id)
const score = { win: 0, lose: 0, draw: 0 }

function play(mine) {
  const theirs = arcade.pick(spock.MOVES)
  const result = spock.duel(mine, theirs)
  score[result] += 1
  el('mine').innerHTML = arcade.icon(ICONS[mine])
  el('theirs').innerHTML = arcade.icon(ICONS[theirs])
  arcade.put('you', score.win)
  arcade.put('machine', score.lose)
  arcade.put('draws', score.draw)
  const tone = { win: 'good', lose: 'bad', draw: '' }[result]
  arcade.say(t(result, { mine: t(mine), theirs: t(theirs) }), tone)
}

spock.MOVES.forEach((move) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.innerHTML = `${arcade.icon(ICONS[move])}<span>${t(move)}</span>`
  const [a, b] = spock.BEATS[move].map((other) => t(other))
  button.title = t('beats', { a, b })
  button.addEventListener('click', () => play(move))
  el('choices').append(button)
})

addEventListener('keydown', (event) => {
  const move = spock.MOVES[Number(event.key) - 1]
  if (move && !event.repeat) play(move)
})

arcade.say(t('ready'))
