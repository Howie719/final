(() => {
  const { rooms, columns, rows, start, exit, makeDemo, canPeek, privatePeek, availableMoves, movePawn } = window.uncertainRooms;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const slides = $$('.slide');
  const notes = window.presentationNotes;
  const chapters = [
    { id: 'A', title: 'Rules and spatial uncertainty' },
    { id: 'B', title: 'Visual and physical design' },
    { id: 'C', title: 'Experience across formats' }
  ];
  const count = $('#count');
  const prev = $('#prev');
  const next = $('#next');
  let current = 0;

  function twoDigits(number) {
    return String(number).padStart(2, '0');
  }

  function slideNumber() {
    const hash = location.hash.slice(1);
    if (!/^\d+$/.test(hash)) return 1;
    return Math.max(1, Math.min(slides.length, Number(hash)));
  }

  function showSlide(number, moveFocus = false) {
    if (current === 0 && number !== 1) $('#intro').pause();
    current = number - 1;
    slides.forEach((slide, index) => { slide.hidden = index !== current; });
    const slide = slides[current];
    if (number === 11) setTraceMoment('now');
    else $('#optional-prototype').open = false;
    count.textContent = `${twoDigits(number)} / ${twoDigits(slides.length)}`;
    count.setAttribute('aria-label', `Page ${number} of ${slides.length}`);
    $('#chapter').textContent = slide.dataset.title;
    prev.disabled = number === 1;
    next.disabled = number === slides.length;
    $$('#links a').forEach(link => {
      if (link.hash === `#${number}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (moveFocus) {
      const heading = slide.querySelector('h1, h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function go(number) {
    if (number < 1 || number > slides.length) return;
    if (location.hash !== `#${number}`) history.pushState(null, '', `#${number}`);
    showSlide(number, true);
  }

  function timeLabel(seconds) {
    return `${Math.floor(seconds / 60)}:${twoDigits(seconds % 60)}`;
  }

  $('#links').innerHTML = chapters.map(chapter => {
    const pages = slides.filter((_, index) => notes[index].speaker === chapter.id);
    const seconds = pages.reduce((total, page) => total + notes[Number(page.dataset.page) - 1].seconds, 0);
    return `<div class="contents-group"><h3>${chapter.id} / ${chapter.title}</h3><span class="label">Speaker ${chapter.id} · ${timeLabel(seconds)}</span>
      ${pages.map(page => `<a href="#${page.dataset.page}"><span>${twoDigits(page.dataset.page)}</span>${page.dataset.title}</a>`).join('')}</div>`;
  }).join('');

  prev.addEventListener('click', () => go(current));
  next.addEventListener('click', () => go(current + 2));
  window.addEventListener('hashchange', () => {
    if (location.hash === '#slide-content') return;
    document.querySelector('dialog[open]')?.close();
    showSlide(slideNumber(), true);
  });
  document.addEventListener('click', event => {
    const dialogButton = event.target.closest('[data-open]');
    if (dialogButton) {
      const dialog = document.getElementById(dialogButton.dataset.open);
      document.querySelector('dialog[open]')?.close();
      if (dialog.id === 'speaker-notes') {
        const note = notes[current];
        const chapter = chapters.find(item => item.id === note.speaker);
        $('#notes-meta').textContent = `Page ${twoDigits(note.page)} / Speaker ${note.speaker} / Target ${timeLabel(note.seconds)}`;
        $('#notes-title').textContent = slides[current].dataset.title;
        $('#notes-text').replaceChildren();
        note.beats.forEach((beat, index) => {
          const section = document.createElement('section');
          const cue = document.createElement('p');
          cue.className = 'script-cue';
          cue.textContent = `Action ${index + 1} / ${beat.action}`;
          const speech = document.createElement('p');
          speech.textContent = beat.speech;
          section.append(cue, speech);
          $('#notes-text').append(section);
        });
        $('#notes-next').textContent = `Next / ${note.next}`;
        $('#full-script-link').href = `manuscript.html#page-${note.page}`;
      }
      dialog.showModal();
      return;
    }
    const link = event.target.closest('a[href^="#"]');
    if (!link || !/^#\d+$/.test(link.hash) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.querySelector('dialog[open]')?.close();
    go(Number(link.hash.slice(1)));
    if (link.hasAttribute('data-prototype-open')) {
      $('#optional-prototype').open = true;
      $('#optional-prototype').scrollIntoView({ block: 'start' });
    }
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || event.target.closest?.('[data-interactive], input, textarea, select')) return;
    const targets = { ArrowLeft: current, PageUp: current, ArrowRight: current + 2, PageDown: current + 2, Home: 1, End: slides.length };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    go(targets[event.key]);
  });

  const full = $('#full');
  if (!document.fullscreenEnabled) full.hidden = true;
  full.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      full.textContent = 'Use browser fullscreen';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    full.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen ↗';
  });

  function boardMarkup(renderCell) {
    const headings = '<span aria-hidden="true"></span>' + columns.map(column => `<span class="axis" aria-hidden="true">${column}</span>`).join('');
    return headings + rows.map(row => `<span class="axis" aria-hidden="true">${row}</span>${columns.map(column => renderCell(column + row)).join('')}`).join('');
  }

  function landmark(square) {
    if (square === start) return 'Start';
    if (square === exit) return 'Exit';
    return '';
  }

  function cellClass(square) {
    if (square === start) return ' cell-start';
    if (square === exit) return ' cell-exit';
    return '';
  }

  function cellFace(square, face) {
    const content = face || '<span class="door-mark"></span>';
    return `<span class="cell-coordinate" aria-hidden="true">${square}</span><span class="cell-face" aria-hidden="true">${content}</span>`;
  }

  const setupBoard = $('#setup-board');
  setupBoard.closest('.board-figure').dataset.interactive = '';
  setupBoard.innerHTML = boardMarkup(square => {
    const fixed = landmark(square);
    return `<button class="cell${cellClass(square)}" type="button" data-square="${square}" aria-label="${square}, ${fixed || 'face down'}" aria-pressed="false">${cellFace(square, fixed)}</button>`;
  });
  setupBoard.addEventListener('click', event => {
    const cell = event.target.closest('[data-square]');
    if (!cell) return;
    const square = cell.dataset.square;
    setupBoard.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    cell.setAttribute('aria-pressed', 'true');
    if (square === start) $('#map-info').textContent = 'A1 · Start. A safe square with no room card, die roll or refresh.';
    else if (square === exit) $('#map-info').textContent = 'E5 · Exit. Reaching it ends the game, including through forced movement.';
    else $('#map-info').textContent = `${square} · An ordinary room starts face down. It refreshes when the last pawn leaves.`;
  });

  const roomSelector = $('#room-selector');
  roomSelector.dataset.interactive = '';
  roomSelector.innerHTML = Object.entries(rooms).map(([id, room]) => `
    <button class="room-option" type="button" data-room="${id}" aria-pressed="false">
      <img src="assets/card-${id}.png" alt=""><span>${room.name}</span>
    </button>`).join('');

  function selectRoom(id) {
    const room = rooms[id];
    roomSelector.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    roomSelector.querySelector(`[data-room="${id}"]`).setAttribute('aria-pressed', 'true');
    $('#room-detail').innerHTML = `<img src="assets/${room.photo}" alt="${room.alt}">
      <div><p class="label">${room.number} / ${room.cue}</p><p>${room.idea}</p></div>
      <dl class="result-pair"><div><dt>1–3</dt><dd>${room.low}</dd></div><div><dt>4–6</dt><dd>${room.high}</dd></div></dl>`;
  }

  roomSelector.addEventListener('click', event => {
    const option = event.target.closest('[data-room]');
    if (option) selectRoom(option.dataset.room);
  });
  selectRoom('pool');

  const refreshDescriptions = [
    'B2 / Two pawns remain. Poolcore is public.',
    'B2 / The Adventurer leaves. One pawn remains, so Poolcore stays.',
    'B2 / The Locksmith leaves. Replace the empty room face down. Its new identity is unknown.'
  ];
  function selectRefreshStep(step) {
    $$('[data-refresh-step]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.refreshStep) === step)));
    $$('.refresh-steps > li').forEach((item, index) => {
      item.classList.toggle('current-step', index === step);
      if (index === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    $('#refresh-status').textContent = refreshDescriptions[step];
  }
  $$('[data-refresh-step]').forEach(button => button.addEventListener('click', () => selectRefreshStep(Number(button.dataset.refreshStep))));
  selectRefreshStep(0);

  const demoBoard = $('#demo-board');
  const demoActions = $('#demo-actions');
  const demoLog = $('#demo-log');
  const peek = $('#peek');
  const peekOpen = $('#peek-open');
  let demo = makeDemo();

  const steps = [
    ['01 / Two pawns', 'Move the Adventurer from B2 to B3.'],
    ['02 / One pawn remains', 'Move the Locksmith from B2 to C2.'],
    ['03 / B2 replaced face down', 'Return to B2 or try the route through C3.']
  ];

  function renderDemo(events = []) {
    const moves = availableMoves(demo);
    const refreshed = events.filter(event => event.refresh).map(event => event.square);
    demoBoard.innerHTML = boardMarkup(square => {
      const card = demo.cards[square];
      const face = landmark(square) || (card?.revealed ? rooms[card.room].name : '');
      const occupants = Object.entries(demo.pawns).filter(([, pawn]) => pawn.square === square);
      const pawns = occupants.map(([role, pawn]) => `<b class="pawn ${role}">${pawn.name[0]}</b>`).join('');
      const status = face || (card?.revision ? 'face-down replacement' : 'face down');
      const description = [square, status, ...occupants.map(([, pawn]) => pawn.name)].join(', ');
      const move = moves.includes(square);
      const tag = move ? 'button' : 'div';
      const attributes = move ? `type="button" data-move="${square}" aria-label="Move to ${description}"` : `role="img" aria-label="${description}"`;
      const revision = card?.revision ? `<span class="cell-revision" aria-hidden="true">R${card.revision}</span>` : '';
      return `<${tag} ${attributes} data-square="${square}" class="cell${cellClass(square)}${card?.revealed ? ` revealed ${card.room}` : ''}${card?.revision ? ' refreshed' : ''}${refreshed.includes(square) ? ' just-refreshed' : ''}">
        ${cellFace(square, face)}${revision}<span class="occupants" aria-hidden="true">${pawns}</span>
      </${tag}>`;
    });
    const last = demo.lastResult;
    const step = steps[demo.turn] || ['Sequence complete', last.to === 'B2' ? 'The Adventurer reveals the new room at B2.' : 'The Adventurer takes C3. B2 stays face down.'];
    $('#demo-step').textContent = step[0];
    $('#demo-instruction').textContent = step[1];
    const rollLabel = last?.die === null ? 'High result carried over from B3' : `Roll ${last?.die}`;
    const target = last?.die === null ? ' The Locksmith is the only target in this sequence.' : '';
    $('#demo-effect').textContent = last ? `${last.to} · ${last.room} · ${rollLabel}. ${last.effect}${target}` : 'The Adventurer and Locksmith share revealed Poolcore.';
    demoActions.innerHTML = moves.map((square, index) => `<button class="${index === 0 ? 'primary' : 'quiet'}" type="button" data-move="${square}">${demo.turn === 2 && square === 'B2' ? 'Return to' : 'Move to'} ${square} <span aria-hidden="true">→</span></button>`).join('');
    peekOpen.hidden = demo.turn !== 2;
    peekOpen.disabled = !canPeek(demo);
    peekOpen.firstChild.textContent = demo.peekUsed ? 'Private peek used ' : 'Private peek ';
    for (const event of events) {
      const row = document.createElement('li');
      const square = document.createElement('strong');
      const message = document.createElement('span');
      square.textContent = event.square;
      message.textContent = event.text;
      row.append(square, message);
      demoLog.append(row);
    }
  }

  function resetDemo() {
    if (peek.open) peek.close();
    demo = makeDemo();
    demoLog.replaceChildren();
    renderDemo([{ square: 'B2', text: 'Two pawns share revealed Poolcore.' }]);
  }

  function chooseMove(event) {
    const button = event.target.closest('[data-move]');
    if (!button) return;
    const events = movePawn(demo, button.dataset.move);
    if (!events) return;
    renderDemo(events);
    const focus = demoActions.querySelector('button') || $('#demo-instruction');
    if (focus.tagName === 'H3') focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
  }

  demoBoard.addEventListener('click', chooseMove);
  demoActions.addEventListener('click', chooseMove);
  $('#reset-demo').addEventListener('click', resetDemo);
  peekOpen.addEventListener('click', () => {
    if (canPeek(demo)) peek.showModal();
  });
  $('#peek-reveal').addEventListener('click', () => {
    const cards = privatePeek(demo);
    if (!cards.length) return;
    $('#peek-cards').innerHTML = cards.map(({ square, name }) => `<li><strong>${square}</strong>${name}</li>`).join('');
    $('#peek-gate').hidden = true;
    $('#peek-results').hidden = false;
    peek.querySelector('.dialog-close').focus();
  });
  peek.addEventListener('close', () => {
    $('#peek-cards').replaceChildren();
    $('#peek-results').hidden = true;
    $('#peek-gate').hidden = false;
    peekOpen.disabled = !canPeek(demo);
    peekOpen.firstChild.textContent = demo.peekUsed ? 'Private peek used ' : 'Private peek ';
    if (demo.peekUsed) demoActions.querySelector('button')?.focus({ preventScroll: true });
  });


  function setTraceMoment(moment) {
    const later = moment === 'later';
    $('#trace-comparison').dataset.moment = moment;
    $('#paper-now').hidden = later;
    $('#paper-later').hidden = !later;
    $$('[data-trace-moment]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.traceMoment === moment)));
    $('#trace-status').textContent = later
      ? 'The room stays hidden in both formats. The screen keeps a visible record; its effect on memory still needs testing.'
      : 'At the change, both formats give a visible cue. This is an illustrated comparison.';
  }
  $$('[data-trace-moment]').forEach(button => button.addEventListener('click', () => setTraceMoment(button.dataset.traceMoment)));

  resetDemo();
  showSlide(slideNumber());
})();
