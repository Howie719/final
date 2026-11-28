// Shared room reference and the deterministic B2 playtest fixture.
(() => {
  const rooms = {
    pool: {
      name: 'Poolcore', number: '01', photo: 'pool.jpg', alt: 'Empty pools surrounded by repeating tiled walls',
      cue: 'Pool sign', idea: 'The sign suggests calm water. On a low roll, the whole group shifts down.',
      low: 'Everyone moves down one square where possible.',
      high: 'Skip your next ordinary room roll and apply that room’s 4–6 effect. Consume this status, then regain it if the effect is Poolcore’s high result.'
    },
    y2k: {
      name: 'Y2K', number: '02', photo: 'y2k.jpg', alt: 'An empty shopping mall storefront',
      cue: 'Desktop window', idea: 'A familiar window suggests returning to a previous state.',
      low: 'Return to the square where your previous normal turn ended. Use A1 until you have completed a turn. This is forced movement and skips the destination reveal and effect.',
      high: 'Gain an extra move this turn if you have not already gained one. An extra move earns no further extra move.'
    },
    urban: {
      name: 'Urban Legend', number: '03', photo: 'uncanny.jpg', alt: 'An empty retail space',
      cue: 'Posted notice', idea: 'An ordinary notice becomes an instruction that can stop a player in place.',
      low: 'Everyone moves left one square where possible.',
      high: 'Choose another player. On their next normal turn they stay in place and resolve their current room. The restriction ends after that turn.'
    },
    cyber: {
      name: 'Cyberpunk', number: '04', photo: 'cyber.jpg', alt: 'Neon signs above Nathan Road at night',
      cue: 'Circuit traces', idea: 'An interface that appears to offer a choice directs a player down instead.',
      low: 'Move down one square if possible. This is forced movement.',
      high: 'Choose another player. Their next normal move must be down. If blocked, they stay and resolve their current room. The restriction ends after that resolution and leaves extra moves free.'
    },
    retro: {
      name: 'Retrofuturism', number: '05', photo: 'retro.jpg', alt: 'Curved space-age interior of the TWA Flight Center',
      cue: 'Orbit diagram', idea: 'The promise of a future technology becomes a temporary loss of ability.',
      low: 'Your identity ability is disabled through the end of your next two normal turns.',
      high: 'Disable another player’s identity ability through the end of their next two normal turns. Existing bans never extend or stack.'
    }
  };
  const columns = ['A', 'B', 'C', 'D', 'E'];
  const rows = [5, 4, 3, 2, 1];
  const squares = rows.flatMap(row => columns.map(column => column + row));
  const start = 'A1';
  const exit = 'E5';
  const roomSquares = squares.filter(square => square !== start && square !== exit);
  const turns = [
    { role: 'adventurer', moves: ['B3'], roll: 5 },
    { role: 'locksmith', moves: ['C2'], roll: 2 },
    { role: 'adventurer', moves: ['B2', 'C3'] }
  ];

  function makeDemo() {
    const scriptedCards = { A3: 'y2k', B4: 'retro', B2: 'pool', B3: 'pool', C2: 'retro', C3: 'cyber' };
    const supply = ['urban', 'y2k'];
    const deck = Array.from({ length: 6 }, () => Object.keys(rooms)).flat();
    for (const room of [...Object.values(scriptedCards), ...supply]) deck.splice(deck.indexOf(room), 1);
    const cards = Object.fromEntries(roomSquares.map(square => [square, {
      room: scriptedCards[square] ?? deck.shift(),
      revealed: square === 'B2',
      revision: 0
    }]));
    return {
      cards,
      pawns: {
        adventurer: { name: 'Adventurer', square: 'B2', nextHigh: false },
        locksmith: { name: 'Locksmith', square: 'B2', nextHigh: false }
      },
      reserve: supply.concat(deck),
      discard: [],
      turn: 0,
      peekUsed: false,
      lastResult: null
    };
  }

  function adjacent(a, b) {
    return Math.abs(columns.indexOf(a[0]) - columns.indexOf(b[0])) + Math.abs(Number(a[1]) - Number(b[1])) === 1;
  }

  function canPeek(state) {
    return state.turn === 2 && !state.peekUsed;
  }

  function privatePeek(state) {
    if (!canPeek(state)) return [];
    state.peekUsed = true;
    const square = state.pawns.adventurer.square;
    return roomSquares.filter(target => adjacent(square, target)).map(target => ({
      square: target,
      name: rooms[state.cards[target].room].name
    }));
  }

  function availableMoves(state) {
    const turn = turns[state.turn];
    return turn ? turn.moves.filter(target => adjacent(state.pawns[turn.role].square, target)) : [];
  }

  function movePawn(state, to) {
    if (!availableMoves(state).includes(to)) return null;
    const { role, roll } = turns[state.turn];
    const pawn = state.pawns[role];
    const from = pawn.square;
    const events = [];
    pawn.square = to;

    const previous = state.cards[from];
    const remaining = Object.values(state.pawns).filter(player => player.square === from).length;
    if (remaining) {
      events.push({ square: from, text: 'One pawn remains.' });
    } else {
      state.discard.push(previous.room);
      state.cards[from] = { room: state.reserve.shift(), revealed: false, revision: previous.revision + 1 };
      events.push({ square: from, text: 'Room replaced face down.', refresh: true });
    }

    const card = state.cards[to];
    const room = rooms[card.room];
    card.revealed = true;
    const die = pawn.nextHigh ? null : roll;
    const high = die === null || die >= 4;
    pawn.nextHigh = card.room === 'pool' && high;
    state.lastResult = { to, room: room.name, die, effect: high ? room.high : room.low };
    state.turn += 1;
    events.push({ square: to, text: `${room.name} revealed.` });
    return events;
  }

  window.uncertainRooms = { rooms, columns, rows, start, exit, makeDemo, canPeek, privatePeek, availableMoves, movePawn };
})();
