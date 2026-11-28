(() => {
  const notes = window.presentationNotes;
  const index = document.getElementById('script-contents');
  const pages = document.getElementById('script-pages');
  const time = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const roles = { A: 'Rules and spatial uncertainty', B: 'Visual and physical design', C: 'Experience across formats' };
  for (const speaker of ['A', 'B', 'C']) {
    const group = element('div', '', 'script-group');
    group.append(element('h2', `${speaker} / ${roles[speaker]}`));
    for (const note of notes.filter(item => item.speaker === speaker)) {
      const link = element('a', `${String(note.page).padStart(2, '0')} · ${note.title}`);
      link.href = `#page-${note.page}`;
      group.append(link);
    }
    index.append(group);
  }
  for (const note of notes) {
    const section = element('section', '', 'script-page');
    section.id = `page-${note.page}`;
    section.append(element('p', `Website page ${String(note.page).padStart(2, '0')} / Speaker ${note.speaker} / Target ${time(note.seconds)}`, 'eyebrow'));
    section.append(element('h2', note.title));
    for (const [i, beat] of note.beats.entries()) {
      const block = element('div', '', 'script-beat');
      block.append(element('p', `Action ${i + 1} / ${beat.action}`, 'script-cue'));
      block.append(element('p', beat.speech, 'spoken'));
      section.append(block);
    }
    section.append(element('p', `Next / ${note.next}`, 'script-next'));
    const open = element('a', `Open website page ${note.page} ↗`, 'page-link');
    open.href = `index.html#${note.page}`;
    open.target = '_blank';
    open.rel = 'noopener';
    section.append(open);
    pages.append(section);
  }
  document.getElementById('print-script').addEventListener('click', () => window.print());
  if (/^#page-\d+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView();
})();
