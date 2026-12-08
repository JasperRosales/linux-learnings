// Home: a terminal session as the hero, then the visual roadmap.

import { h, esc, pip, cargoBar } from '../dom.js';
import { store, lessonProgress, courseProgress } from '../store.js';

export function renderHome(main, course) {
  const p = courseProgress(course.lessons);
  const next = nextLesson(course);
  const started = p.done > 0;

  main.innerHTML = '';
  const hero = h('section.hero',
    h('div.hero-copy',
      h('h1', 'Learn Linux from the command line up.'),
      h('p.lede', { html: `${course.lessons.length} lessons that follow the <a href="https://roadmap.sh/linux" target="_blank" rel="noopener">roadmap.sh Linux path</a>, from your first <code>ls</code> to systemd units, disk management, networking and shell scripting. Every lesson shows real commands and their real output, ready to copy into a terminal of your own.` }),
      h('p.lede.small', 'Each lesson ends with a checklist and a short quiz. Tick what you can do, answer what you know, and the roadmap below fills in. Progress stays in this browser.'),
      h('div.hero-actions',
        next ? h('a.btn.btn-primary', { href: `#/learn/${next.id}` }, started ? `Continue: ${next.title}` : `Start with ${next.title}`) : h('a.btn.btn-primary', { href: '#/progress' }, 'Review your progress'),
        h('a.btn', { href: '#/learn/your-terminal' }, 'Meet the terminal'),
      ),
    ),
    terminal(p, next),
  );

  const legend = h('div.legend',
    h('span', { html: `${pip(0)} not started` }),
    h('span', { html: `${pip(0.4)} in progress` }),
    h('span', { html: `${pip(1)} done` }),
    h('span', { html: '<i class="next-swatch"></i> up next' }),
  );

  const map = h('div.roadmap');
  for (const sec of course.sections) map.append(sectionBlock(sec, next));

  main.append(
    hero,
    h('section.map-wrap', { 'aria-labelledby': 'map-title' },
      h('div.map-head', h('h2#map-title', 'The roadmap'), legend),
      h('p.muted.map-note', 'Sections run top to bottom in the order roadmap.sh suggests. Open any lesson in any order; the sidebar keeps the same list.'),
      map,
    ),
    howTo(),
  );
}

/** First lesson that is not complete, starting after the last one you opened. */
export function nextLesson(course) {
  const last = course.byId.get(store.get().last);
  const order = course.lessons;
  const start = last ? last.index : 0;
  for (let k = 0; k < order.length; k++) {
    const l = order[(start + k) % order.length];
    if (!lessonProgress(l).complete) return l;
  }
  return null;
}

function terminal(p, next) {
  const bar = cargoBar(p.complete / p.lessons, 20);
  const lines = [
    `<span class="d-prompt">you@web-01</span><span class="d-blue">:~$</span> ls -l /etc | head -3`,
    `drwxr-xr-x 2 root root   4096 apt`,
    `-rw-r--r-- 1 root root    712 hostname`,
    `-rw-r--r-- 1 root root     91 hosts`,
    `<span class="d-prompt">you@web-01</span><span class="d-blue">:~$</span> chmod +x backup.sh`,
    `<span class="d-prompt">you@web-01</span><span class="d-blue">:~$</span> sudo systemctl restart nginx`,
    `<span class="d-prompt">you@web-01</span><span class="d-blue">:~$</span> <span class="d-cursor">▊</span>`,
    ``,
    `<span class="d-ok"># every command above is taught in this course,</span>`,
    `<span class="d-ok"># with what it prints and why it works that way.</span>`,
    ``,
    `<span class="d-ok">    Learning</span> ${bar.replace(/ /g, '&nbsp;')} ${p.complete}/${p.lessons} lessons`,
    next ? `<span class="d-ok">        Next</span> ${esc(next.title)}` : `<span class="d-ok">    Finished</span> every lesson`,
  ];
  const pre = h('pre.diag', { 'aria-label': 'A sample terminal session and your course progress' });
  pre.innerHTML = lines.map((l, i) => `<span class="dl" style="--i:${i}">${l}</span>`).join('\n');
  return h('div.hero-term', pre);
}

function sectionBlock(sec, next) {
  const progress = sec.items.map(lessonProgress);
  const done = progress.filter((x) => x.complete).length;
  const ratio = sec.items.length ? progress.reduce((a, x) => a + x.ratio, 0) / sec.items.length : 0;
  const half = Math.ceil(sec.items.length / 2);
  const left = sec.items.slice(0, half);
  const right = sec.items.slice(half);

  const node = (l) => {
    const pr = lessonProgress(l);
    const cls = pr.complete ? '.done' : pr.done ? '.started' : '';
    const isNext = next && next.id === l.id;
    return h('li', h('a.topic' + cls + (isNext ? '.next' : ''), {
      href: `#/learn/${l.id}`,
      title: l.nodes.length ? `Covers: ${l.nodes.join(', ')}` : l.summary,
    }, h('span', { html: pip(pr.ratio) }), h('span.t', l.title), isNext ? h('span.next-tag', 'next') : null));
  };

  return h('div.map-section', { 'data-sec': sec.id },
    h('ul.side.left', left.map(node)),
    h('a.hub', { href: `#/learn/${sec.items[0].id}` },
      h('strong', sec.title),
      h('span.hub-blurb', sec.blurb),
      h('span.hub-meter', h('i', { style: { width: `${Math.round(ratio * 100)}%` } })),
      h('span.hub-count', `${done} of ${sec.items.length} done`),
    ),
    h('ul.side.right', right.map(node)),
  );
}

function howTo() {
  return h('section.howto', { 'aria-labelledby': 'howto-title' },
    h('h2#howto-title', 'How each lesson works'),
    h('ol',
      h('li', h('strong', 'Read the commands. '), 'Every block shows the exact command and what it prints. Copy buttons are there so you can try each one on a real or virtual Linux machine as you read.'),
      h('li', h('strong', 'Understand the why. '), 'Callouts, tables and deep dives explain what the system does under the command: permissions, streams, units, packets.'),
      h('li', h('strong', 'Prove it. '), 'Try the exercise, answer the quiz, then tick the checklist items you can honestly do. A lesson turns green when every item and question is done.'),
    ),
  );
}
