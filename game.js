const size = 15;
const human = 1;
const computer = 2;
const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
const board = document.querySelector('#board');
const status = document.querySelector('#status');
const undo = document.querySelector('#undo');
const cells = [];
const moves = [];
const positions = Array.from({ length: size * size }, () => 0);
let winningLine = [];
let waiting = false;
let timer;
let ended = false;

function neighbor(index, dx, dy, distance) {
  const x = index % size + dx * distance;
  const y = Math.floor(index / size) + dy * distance;
  return x >= 0 && x < size && y >= 0 && y < size ? y * size + x : -1;
}

function lineAt(index, player, dx, dy) {
  const line = [index];
  let open = 0;
  for (const sign of [-1, 1]) {
    let distance = 1;
    let next = neighbor(index, dx, dy, sign * distance);
    while (positions[next] === player) {
      line.push(next);
      distance += 1;
      next = neighbor(index, dx, dy, sign * distance);
    }
    open += Number(positions[next] === 0);
  }
  return { line, open };
}

function evaluate(index, player) {
  const scores = [[0, 0, 0], [0, 2, 6], [0, 12, 45], [0, 95, 550], [0, 1900, 14000]];
  let score = 0;
  for (const [dx, dy] of directions) {
    const { line, open } = lineAt(index, player, dx, dy);
    if (line.length >= 5) return Infinity;
    score += scores[line.length][open];
  }
  return score;
}

function chooseMove() {
  let bestIndex;
  let bestScore = -Infinity;
  for (let index = 0; index < positions.length; index += 1) {
    if (positions[index]) continue;
    const attack = evaluate(index, computer);
    if (attack === Infinity) return index;
    const defense = evaluate(index, human);
    const distance = Math.abs(index % size - 7) + Math.abs(Math.floor(index / size) - 7);
    const score = defense === Infinity ? 1000000 - distance : attack * 1.1 + defense - distance * .08;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }
  return bestIndex;
}

function render() {
  const last = moves.at(-1);
  for (const [index, cell] of cells.entries()) {
    const player = positions[index];
    const name = ['', '흑돌', '백돌'][player];
    if (cell.dataset.player !== String(player)) {
      cell.dataset.player = player;
      cell.replaceChildren();
      if (player) {
        const stone = document.createElement('span');
        stone.className = 'piece ' + (player === human ? 'black' : 'white');
        cell.append(stone);
      }
      cell.setAttribute('aria-label', cell.dataset.coordinate + ' ' + (name || '빈 교차점'));
    }
    cell.setAttribute('aria-disabled', String(Boolean(player || waiting || ended)));
    cell.classList.toggle('last', index === last);
    cell.classList.toggle('win', winningLine.includes(index));
  }
  document.querySelector('#count').textContent = moves.length + '수';
  document.querySelector('#human').classList.toggle('active', !ended && !waiting);
  document.querySelector('#computer').classList.toggle('active', !ended && waiting);
  undo.disabled = !moves.length;
  status.textContent = winningLine.length
    ? (positions[last] === human ? '내가 이겼어요!' : '컴퓨터가 이겼어요')
    : ended ? '무승부' : waiting ? '컴퓨터가 생각 중…' : '내 차례';
}

function place(index, player) {
  positions[index] = player;
  moves.push(index);
  winningLine = directions.map(([dx, dy]) => lineAt(index, player, dx, dy).line)
    .filter(line => line.length >= 5).flat();
  ended = winningLine.length > 0 || moves.length === positions.length;
  const placementSound = player === human ? 'black' : 'white';
  const resultSound = winningLine.length ? (player === human ? 'win' : 'lose') : 'draw';
  playSound(placementSound, ended ? resultSound : null);
}

function playHuman(index) {
  if (waiting || ended || positions[index]) return;
  unlockSound();
  place(index, human);
  if (!ended) {
    waiting = true;
    timer = setTimeout(() => {
      place(chooseMove(), computer);
      waiting = false;
      render();
    }, 320);
  }
  render();
}

function clearResult() {
  clearTimeout(timer);
  waiting = false;
  ended = false;
  winningLine = [];
}

undo.addEventListener('click', () => {
  const last = moves.at(-1);
  if (positions[last] === computer) positions[moves.pop()] = 0;
  if (moves.length) positions[moves.pop()] = 0;
  clearResult();
  render();
});

document.querySelector('#reset').addEventListener('click', () => {
  clearResult();
  moves.length = 0;
  positions.fill(0);
  render();
});

for (let index = 0; index < positions.length; index += 1) {
  const x = index % size;
  const y = Math.floor(index / size);
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'cell';
  cell.dataset.coordinate = (y + 1) + '행 ' + (x + 1) + '열';
  cell.tabIndex = index === 112 ? 0 : -1;
  cell.classList.toggle('star', (x === 7 && y === 7) || ([3, 11].includes(x) && [3, 11].includes(y)));
  cell.addEventListener('click', () => playHuman(index));
  cell.addEventListener('focus', () => {
    board.querySelector('[tabindex="0"]').tabIndex = -1;
    cell.tabIndex = 0;
  });
  cell.addEventListener('keydown', event => {
    const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    cells[neighbor(index, ...offset, 1)]?.focus();
  });
  cells.push(cell);
  board.append(cell);
}
render();
