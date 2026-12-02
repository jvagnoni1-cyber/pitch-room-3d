// Builds the options panel from the GROUPS definitions in options.js.
// onChange receives a patch object, e.g. { fogMult: 1.5 }.

import { GROUPS } from './options.js';

export function mountOptions(root, opts, onChange) {
  root.textContent = '';
  for (const group of GROUPS) {
    const det = document.createElement('details');
    det.className = 'group';
    det.open = !!group.open;

    const sum = document.createElement('summary');
    sum.textContent = group.title;
    det.append(sum);

    for (const item of group.items) det.append(makeRow(item, opts, onChange));
    root.append(det);
  }
}

function makeRow(item, opts, onChange) {
  const row = document.createElement('label');
  row.className = 'opt';

  const name = document.createElement('span');
  name.textContent = item.label;
  row.append(name);

  if (item.type === 'range') {
    const input = document.createElement('input');
    input.type = 'range';
    input.min = item.min;
    input.max = item.max;
    input.step = item.step;
    input.value = opts[item.key];

    const out = document.createElement('output');
    out.textContent = Number(opts[item.key]).toFixed(item.step < 1 ? 2 : 0);

    input.addEventListener('input', () => {
      const v = parseFloat(input.value);
      out.textContent = v.toFixed(item.step < 1 ? 2 : 0);
      onChange({ [item.key]: v });
    });
    row.append(input, out);
  } else if (item.type === 'select') {
    const input = document.createElement('select');
    for (const [value, text] of item.choices) input.append(new Option(text, value));
    input.value = opts[item.key];
    input.addEventListener('change', () => onChange({ [item.key]: input.value }));
    row.append(input);
  } else if (item.type === 'toggle') {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!opts[item.key];
    input.addEventListener('change', () => onChange({ [item.key]: input.checked }));
    row.append(input);
  }
  return row;
}
