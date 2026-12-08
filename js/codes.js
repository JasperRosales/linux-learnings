// Static code blocks: highlighted, numbered, with a copy button.
// There is deliberately no editor and no run button — lessons show the
// commands and their output, and the reader tries them on a real machine.

import { h, icons, toast } from './dom.js';
import { highlight } from './highlight.js';

const LANG_FILE = {
  bash: 'terminal', sh: 'terminal', console: 'terminal',
  text: 'output', output: 'output', conf: 'config', service: 'unit file',
};

/** Render one parsed code block as a read-only highlighted figure. */
export function codeBlock(block) {
  const { lang, code } = block;
  const fileName = block.file || LANG_FILE[lang] || lang;
  const isOutput = lang === 'text' || lang === 'output';

  const root = h('figure.code' + (isOutput ? '.plain.output' : ''));
  root.style.margin = '0';

  const copyBtn = h('button', { type: 'button', title: 'Copy code', html: `${icons.copy}<span class="label-text">Copy</span>` });
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast('Copied to clipboard');
    } catch {
      toast('Copy failed: select the code and press Ctrl+C');
    }
  });

  const head = h('figcaption.code-head', h('span.file', fileName), copyBtn);
  const pre = h('pre');
  const codeEl = h('code');
  pre.append(codeEl);
  codeEl.innerHTML = highlight(code, lang) + '\n';
  const gutter = h('div.gutter', { 'aria-hidden': 'true' });
  if (!isOutput) gutter.textContent = Array.from({ length: code.split('\n').length }, (_, i) => i + 1).join('\n');
  const editor = h('div.editor.readonly', gutter, pre);

  root.append(head, editor);
  return root;
}

/** Swap every code placeholder inside `root` for its static block. */
export function mountCodes(root, lesson) {
  root.querySelectorAll('.code-slot').forEach((slot) => {
    const block = lesson.codes[Number(slot.dataset.code)];
    if (!block) return;
    const el = codeBlock(block);
    if (block.flags.has('solution')) {
      const box = h('div.solution', { hidden: true }, el);
      const btn = h('button.btn.solution-toggle', { type: 'button', 'aria-expanded': 'false' }, 'Show a solution');
      btn.addEventListener('click', () => {
        box.hidden = !box.hidden;
        btn.textContent = box.hidden ? 'Show a solution' : 'Hide the solution';
        btn.setAttribute('aria-expanded', String(!box.hidden));
      });
      slot.replaceWith(btn, box);
    } else {
      slot.replaceWith(el);
    }
  });
}
