const tools = [
  {
    id: 'inventory-parser',
    name: 'Inventory Parser',
    render: renderInventoryParser,
  },
  {
    id: 'gear-recommendations',
    name: 'Gear Recommendations [WIP]',
    render: renderGearRecommendations,
  },
];

let activeToolId = tools[0].id;

// Tool id from the URL hash (#gear-recommendations), or null if absent/unknown.
function toolIdFromHash() {
  const id = location.hash.slice(1);
  return tools.some(tool => tool.id === id) ? id : null;
}

function setActiveTool(id) {
  activeToolId = id;
  renderTabs();
  renderActiveTool();
}

function init() {
  activeToolId = toolIdFromHash() || activeToolId;
  window.addEventListener('hashchange', () => {
    const id = toolIdFromHash();
    if (id && id !== activeToolId) setActiveTool(id);
  });
  renderTabs();
  renderSiteLinks();
  renderActiveTool();
}

function renderSiteLinks() {
  const nav = document.getElementById('site-links');
  nav.innerHTML = '';
  SITE_LINKS.forEach(({ label, url }) => {
    const link = document.createElement('a');
    link.className = 'button button-sm bg-primary-light-1 border-subtle hover-border-strong text-primary';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    nav.appendChild(link);
  });
}

function renderTabs() {
  const nav = document.getElementById('tabs');
  nav.innerHTML = '';
  tools.forEach(tool => {
    const link = document.createElement('a');
    const isActive = tool.id === activeToolId;
    link.className = isActive
      ? 'button button-sm bg-primary-1 border-primary-1 text-white hover-bg-primary-2'
      : 'button button-sm bg-primary-light-1 border-subtle hover-border-strong text-primary';
    link.href = `#${tool.id}`;
    link.textContent = tool.name;
    link.setAttribute('role', 'tab');
    link.setAttribute('aria-selected', isActive ? 'true' : 'false');
    nav.appendChild(link);
  });
}

function renderActiveTool() {
  const app = document.getElementById('app');
  const tool = tools.find(t => t.id === activeToolId);
  app.innerHTML = '';
  if (tool) {
    const container = document.createElement('div');
    tool.render(container);
    app.appendChild(container);
  }
}

// ---------- Inventory Parser ----------

const STORAGE_KEY = 'seven-sins-raid-tools.inventory.raw';
const OPTIONS_KEY = 'seven-sins-raid-tools.inventory.options';

const DEFAULT_OPTIONS = {
  removeEmpty: true,
  preserveColors: true,
  customTitle: '',
  customSubtitle: '',
  emptyMessage: '',
  showClassCodes: false,
  colorizeClassCodes: false,
  excludeMogTickets: false,
};

function loadRawInput() {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function saveRawInput(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Ignore storage errors (private mode, quota, etc.).
  }
}

function loadOptions() {
  try {
    const saved = localStorage.getItem(OPTIONS_KEY);
    if (!saved) return DEFAULT_OPTIONS;
    const { customMessage, ...rest } = JSON.parse(saved);
    return { ...DEFAULT_OPTIONS, customTitle: customMessage ?? '', ...rest };
  } catch {
    return DEFAULT_OPTIONS;
  }
}

function saveOptions(options) {
  try {
    localStorage.setItem(OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // Ignore storage errors (private mode, quota, etc.).
  }
}

const SAMPLE_INVENTORY =
`Weapon: \x1b[37mAdroit Mythril Rod of Insight\x1b[0m \x1b[32m[II]\x1b[0m \x1b[32m(+8 INT, +11 DEX)\x1b[0m
Weapon: \x1b[37mInsightful Steel Rod of Precision\x1b[0m \x1b[32m[II]\x1b[0m \x1b[32m(+6 INT, +5 DEX)\x1b[0m
Shield: \x1b[37mStalwart Mythril Shield of Strength\x1b[0m \x1b[37m[I]\x1b[0m \x1b[32m(+5 STR, +11 DEF)\x1b[0m
Helm: \x1b[37mElusive Bronze Helm of Wisdom\x1b[0m \x1b[37m[I]\x1b[0m \x1b[32m(+2 WIS, +2 DODGE)\x1b[0m
Chest: \x1b[37mFast Bronze Armor of Evasion\x1b[0m \x1b[32m[II]\x1b[0m \x1b[32m(+2 ASPD, +2 DODGE)\x1b[0m
Legs: \x1b[37mElusive Mage's Leggings of Slaying\x1b[0m \x1b[32m[II]\x1b[0m \x1b[32m(+3 CRIT, +9 DODGE)\x1b[0m
Dye bag: empty`;

function stripDiscordCodes(text) {
  // Discord/ANSI color codes: ESC[...m
  // The ESC char may be the literal \x1B, or pasted as ^[, or rendered as "\u001b".
  // This regex handles ESC, ^[, or the two-char sequence "[" followed by digits/semicolons and "m".
  return text
    .replace(/\x1B\[[0-9;]*m/g, '')
    .replace(/\^\[[0-9;]*m/g, '')
    .replace(/\[[0-9;]*m/g, '');
}

const CATEGORY_ORDER = ['Weapons', 'Head Gear', 'Chest Gear', 'Leg Gear', 'Shields and Misc Items'];

function detectCategory(line) {
  const trimmed = line.trim();
  if (/^(Weapon|Two-handed):/i.test(trimmed)) return 'Weapons';
  if (/^Helm:/i.test(trimmed)) return 'Head Gear';
  if (/^Legs:/i.test(trimmed)) return 'Leg Gear';
  if (/^Chest:/i.test(trimmed)) return 'Chest Gear';
  return 'Shields and Misc Items';
}

function stripPrefix(line, category) {
  const trimmed = line.trim();
  // Keep prefixes for Weapons and Shields and Misc Items; strip for armour slots.
  if (category === 'Weapons' || category === 'Shields and Misc Items') {
    return trimmed;
  }
  return trimmed
    .replace(/^Helm:\s*/i, '')
    .replace(/^Legs:\s*/i, '')
    .replace(/^Chest:\s*/i, '');
}

function findItemJobs(name) {
  const words = name.split(/\s+of\s+/i)[0].trim().split(/\s+/);
  const typeKey = words[words.length - 1].toLowerCase();
  if (!Object.hasOwn(ITEM_TYPES, typeKey)) return [];
  const type = ITEM_TYPES[typeKey];
  const materials = type.materials || {};
  const materialKey = (words[words.length - 2] || '').toLowerCase();
  const granted = Object.hasOwn(materials, materialKey) ? materials[materialKey] : [];
  return [...new Set([...(type.jobs || []), ...granted])];
}


const CSS_COLORS = {
  aliceblue: '#f0f8ff', antiquewhite: '#faebd7', aqua: '#00ffff', aquamarine: '#7fffd4', azure: '#f0ffff',
  beige: '#f5f5dc', bisque: '#ffe4c4', black: '#000000', blanchedalmond: '#ffebcd', blue: '#0000ff',
  blueviolet: '#8a2be2', brown: '#a52a2a', burlywood: '#deb887', cadetblue: '#5f9ea0', chartreuse: '#7fff00',
  chocolate: '#d2691e', coral: '#ff7f50', cornflowerblue: '#6495ed', cornsilk: '#fff8dc', crimson: '#dc143c',
  cyan: '#00ffff', darkblue: '#00008b', darkcyan: '#008b8b', darkgoldenrod: '#b8860b', darkgray: '#a9a9a9',
  darkgreen: '#006400', darkgrey: '#a9a9a9', darkkhaki: '#bdb76b', darkmagenta: '#8b008b', darkolivegreen: '#556b2f',
  darkorange: '#ff8c00', darkorchid: '#9932cc', darkred: '#8b0000', darksalmon: '#e9967a', darkseagreen: '#8fbc8f',
  darkslateblue: '#483d8b', darkslategray: '#2f4f4f', darkslategrey: '#2f4f4f', darkturquoise: '#00ced1', darkviolet: '#9400d3',
  deeppink: '#ff1493', deepskyblue: '#00bfff', dimgray: '#696969', dimgrey: '#696969', dodgerblue: '#1e90ff',
  firebrick: '#b22222', floralwhite: '#fffaf0', forestgreen: '#228b22', fuchsia: '#ff00ff', gainsboro: '#dcdcdc',
  ghostwhite: '#f8f8ff', gold: '#ffd700', goldenrod: '#daa520', gray: '#808080', green: '#008000',
  greenyellow: '#adff2f', grey: '#808080', honeydew: '#f0fff0', hotpink: '#ff69b4', indianred: '#cd5c5c',
  indigo: '#4b0082', ivory: '#fffff0', khaki: '#f0e68c', lavender: '#e6e6fa', lavenderblush: '#fff0f5',
  lawngreen: '#7cfc00', lemonchiffon: '#fffacd', lightblue: '#add8e6', lightcoral: '#f08080', lightcyan: '#e0ffff',
  lightgoldenrodyellow: '#fafad2', lightgray: '#d3d3d3', lightgreen: '#90ee90', lightgrey: '#d3d3d3', lightpink: '#ffb6c1',
  lightsalmon: '#ffa07a', lightseagreen: '#20b2aa', lightskyblue: '#87cefa', lightslategray: '#778899', lightslategrey: '#778899',
  lightsteelblue: '#b0c4de', lightyellow: '#ffffe0', lime: '#00ff00', limegreen: '#32cd32', linen: '#faf0e6',
  magenta: '#ff00ff', maroon: '#800000', mediumaquamarine: '#66cdaa', mediumblue: '#0000cd', mediumorchid: '#ba55d3',
  mediumpurple: '#9370db', mediumseagreen: '#3cb371', mediumslateblue: '#7b68ee', mediumspringgreen: '#00fa9a', mediumturquoise: '#48d1cc',
  mediumvioletred: '#c71585', midnightblue: '#191970', mintcream: '#f5fffa', mistyrose: '#ffe4e1', moccasin: '#ffe4b5',
  navajowhite: '#ffdead', navy: '#000080', oldlace: '#fdf5e6', olive: '#808000', olivedrab: '#6b8e23',
  orange: '#ffa500', orangered: '#ff4500', orchid: '#da70d6', palegoldenrod: '#eee8aa', palegreen: '#98fb98',
  paleturquoise: '#afeeee', palevioletred: '#db7093', papayawhip: '#ffefd5', peachpuff: '#ffdab9', peru: '#cd853f',
  pink: '#ffc0cb', plum: '#dda0dd', powderblue: '#b0e0e6', purple: '#800080', rebeccapurple: '#663399',
  red: '#ff0000', rosybrown: '#bc8f8f', royalblue: '#4169e1', saddlebrown: '#8b4513', salmon: '#fa8072',
  sandybrown: '#f4a460', seagreen: '#2e8b57', seashell: '#fff5ee', sienna: '#a0522d', silver: '#c0c0c0',
  skyblue: '#87ceeb', slateblue: '#6a5acd', slategray: '#708090', slategrey: '#708090', snow: '#fffafa',
  springgreen: '#00ff7f', steelblue: '#4682b4', tan: '#d2b48c', teal: '#008080', thistle: '#d8bfd8',
  tomato: '#ff6347', turquoise: '#40e0d0', violet: '#ee82ee', wheat: '#f5deb3', white: '#ffffff',
  whitesmoke: '#f5f5f5', yellow: '#ffff00', yellowgreen: '#9acd32',
};

function displayColor(name) {
  return CSS_COLORS[name.toLowerCase()];
}

const ANSI_PALETTE = { black: 0, red: 1, green: 2, yellow: 3, blue: 4, hotpink: 5, cyan: 6, white: 7 };

function colorSgr(name, layer) {
  if (!name) return '';
  const key = name.toLowerCase();
  if (Object.hasOwn(ANSI_PALETTE, key)) return String((layer === 'fg' ? 30 : 40) + ANSI_PALETTE[key]);
  const hex = CSS_COLORS[key];
  if (!hex) return '';
  const n = parseInt(hex.slice(1), 16);
  return `${layer === 'fg' ? 38 : 48};2;${(n >> 16) & 255};${(n >> 8) & 255};${n & 255}`;
}

function classTag(job, preserveColors) {
  const { code, color, bgcolor } = CLASSES[job];
  const codes = [colorSgr(color, 'fg'), colorSgr(bgcolor, 'bg')].filter(Boolean);
  return preserveColors && codes.length ? `\x1B[${codes.join(';')}m${code}\x1B[0m` : code;
}

function annotateItem(line, preserveColors) {
  const plain = stripDiscordCodes(line).replace(/^(Weapon|Two-handed|Shield|Helm|Legs|Chest):\s*/i, '');
  const name = plain.split(/\s+[\[(]/)[0].trim();
  const jobs = findItemJobs(name);
  const index = line.indexOf(name);
  if (!jobs.length || index === -1) return line;
  const tags = jobs.map(job => classTag(job, preserveColors)).join(' ');
  const lead = (line.slice(0, index).match(/(?:\x1B\[[0-9;]*m)+$/) || [''])[0];
  const start = index - lead.length;
  return line.slice(0, start) + `[${tags}] ` + lead + line.slice(index);
}

// Mog Tickets are matched by name, with an optional "Label:" prefix kept from the raw line.
const MOG_TICKET_RE = /^(?:[^:\[(]+:\s*)?Mog(?:['’]s)? Tickets?\s*(?:[\[(]|$)/i;

function parseInventory(input, removeEmpty, preserveColors, showClassCodes, colorizeClassCodes, excludeMogTickets) {
  let lines = input.split('\n');
  if (removeEmpty) {
    lines = lines.filter(line => line.trim() !== '');
  }

  lines = lines.filter(line => {
    const plain = stripDiscordCodes(line).trim();
    return !/^Dye bag:\s*empty$/i.test(plain) && !/^Badge:/i.test(plain);
  });

  if (!preserveColors) {
    lines = lines.map(stripDiscordCodes);
  }

  const groups = {};
  for (const category of CATEGORY_ORDER) {
    groups[category] = [];
  }

  for (const line of lines) {
    const category = detectCategory(line);
    if (excludeMogTickets && category === 'Shields and Misc Items' && MOG_TICKET_RE.test(stripDiscordCodes(line).trim())) continue;
    const item = stripPrefix(line, category);
    groups[category].push(showClassCodes ? annotateItem(item, preserveColors && colorizeClassCodes) : item);
  }

  return groups;
}

function countItems(groups) {
  return Object.values(groups).reduce((sum, items) => sum + items.length, 0);
}

function wrapInCodeBlock(text, language = '') {
  const opener = language ? '```' + language : '```';
  return opener + '\n' + text + '\n```';
}

const MACRO_STYLES = {
  date: 'D',
  'date:s': 'd',
  datetime: 'f',
  'datetime:s': 's',
  time: 't',
};

function expandMacros(text) {
  const epoch = Math.floor(Date.now() / 1000);
  return text.replace(/\{(date|datetime|time)(:s)?\}/g, (match, name, short = '') => {
    const style = MACRO_STYLES[name + short];
    return style ? `<t:${epoch}:${style}>` : match;
  });
}

function quoteText(text) {
  return text ? text.split('\n').map(line => '> ' + line).join('\n') : '';
}

function formatHeading(text, level) {
  const value = expandMacros(text.trim());
  return value ? '#'.repeat(level) + ' ' + value : '';
}

function blankAnsiState() {
  return { bold: false, underline: false, fg: '', bg: '' };
}

function applySgr(state, paramStr) {
  const next = { ...state };
  const parts = paramStr === '' ? ['0'] : paramStr.split(';');
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p === '' || p === '0') Object.assign(next, blankAnsiState());
    else if (p === '1') next.bold = true;
    else if (p === '22') next.bold = false;
    else if (p === '4') next.underline = true;
    else if (p === '24') next.underline = false;
    else if (p === '39') next.fg = '';
    else if (p === '49') next.bg = '';
    else if (p === '38' || p === '48') {
      if (parts.length < i + 5 || parts[i + 1] !== '2') return null;
      const value = parts.slice(i, i + 5).join(';');
      if (p === '38') next.fg = value;
      else next.bg = value;
      i += 4;
    }
    else if (/^(3[0-7]|9[0-7])$/.test(p)) next.fg = p;
    else if (/^(4[0-7]|10[0-7])$/.test(p)) next.bg = p;
    else return null;
  }
  return next;
}

function sgrDiff(cur, next) {
  const removed = (cur.bold && !next.bold) || (cur.underline && !next.underline) || (cur.fg && !next.fg) || (cur.bg && !next.bg);
  if (removed) {
    const full = [next.bold ? '1' : '', next.underline ? '4' : '', next.fg, next.bg].filter(Boolean);
    return `\x1B[${['0', ...full].join(';')}m`;
  }
  const changed = [];
  if (next.bold && !cur.bold) changed.push('1');
  if (next.underline && !cur.underline) changed.push('4');
  if (next.fg !== cur.fg) changed.push(next.fg);
  if (next.bg !== cur.bg) changed.push(next.bg);
  return changed.length ? `\x1B[${changed.join(';')}m` : '';
}

function sameAnsiState(a, b) {
  return a.bold === b.bold && a.underline === b.underline && a.fg === b.fg && a.bg === b.bg;
}

function optimizeAnsi(text) {
  let state = blankAnsiState();
  let emitted = blankAnsiState();
  let out = '';
  let last = 0;
  const emitText = chunk => {
    for (const ch of chunk) {
      const blank = ch === ' ' || ch === '\n';
      const visible = !blank || state.bg || state.underline || emitted.bg || emitted.underline;
      if (visible && !sameAnsiState(state, emitted)) {
        out += sgrDiff(emitted, state);
        emitted = state;
      }
      out += ch;
    }
  };
  const pattern = /\x1B\[([0-9;]*)m/g;
  let match;
  while ((match = pattern.exec(text))) {
    emitText(text.slice(last, match.index));
    last = match.index + match[0].length;
    const next = applySgr(state, match[1]);
    if (!next) return text;
    state = next;
  }
  emitText(text.slice(last));
  return out;
}

function formatSection(items, language, customTitle = '', customSubtitle = '', emptyMessage = '') {
  const body = items.length
    ? wrapInCodeBlock(language ? optimizeAnsi(items.join('\n')) : items.join('\n'), language)
    : quoteText(expandMacros(emptyMessage.trim()));
  const heading = [formatHeading(customTitle, 2), formatHeading(customSubtitle, 3)]
    .filter(Boolean)
    .join('\n');
  return heading ? heading + '\n\n' + body : body;
}

const DISCORD_MESSAGE_LIMIT = 2000;

function renderInventoryParser(container) {
  const template = document.getElementById('tpl-inventory-parser');
  const clone = template.content.cloneNode(true);
  container.appendChild(clone);

  // Collect references by data-ref attribute.
  const refs = {};
  container.querySelectorAll('[data-ref]').forEach(el => {
    refs[el.dataset.ref] = el;
  });

  const { 'raw-input': input, 'output-sections': outputSections, 'remove-empty': removeEmptyBox, 'preserve-colors': preserveColorsBox, 'custom-title': customTitleInput, 'custom-subtitle': customSubtitleInput, 'empty-message': emptyMessageInput, 'class-legend': classLegend, 'class-codes-toggle': classCodesBox, 'colorize-codes-toggle': colorizeBox, 'exclude-mog-toggle': excludeMogBox, 'parser-status': status, 'load-sample': loadSampleBtn } = refs;

  const legendCodes = [];
  Object.values(CLASSES).forEach(({ name, code, color, bgcolor }) => {
    const item = document.createElement('span');
    const codeEl = document.createElement('code');
    codeEl.textContent = code;
    legendCodes.push({ codeEl, color, bgcolor });
    item.append(codeEl, ' ' + name);
    classLegend.appendChild(item);
  });

  function syncLegendColors() {
    const on = colorizeBox.checked;
    legendCodes.forEach(({ codeEl, color, bgcolor }) => {
      codeEl.style.color = on && color ? displayColor(color) || '' : '';
      codeEl.style.backgroundColor = on && bgcolor ? displayColor(bgcolor) || '' : '';
    });
  }

  async function copyText(text, button) {
    if (!text) return;
    const originalText = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied!';
      status.textContent = 'Copied section to clipboard.';
      status.className = 'text-body-3 margin-top-12 text-green-1';
    } catch (err) {
      button.textContent = 'Failed';
      status.textContent = 'Could not copy to clipboard.';
      status.className = 'text-body-3 margin-top-12 text-red-1';
    }
    setTimeout(() => {
      button.textContent = originalText;
      status.className = 'text-body-3 margin-top-12 text-secondary';
      status.textContent = '';
    }, 1800);
  }

  function renderSection(category, items) {
    const language = preserveColorsBox.checked ? 'ansi' : '';
    const section = document.createElement('div');
    section.className = 'bg-sunken border border-subtle rounded-8 padding-12';

    const header = document.createElement('div');
    header.className = 'flex flex-items-center flex-justify-between margin-bottom-8';

    const title = document.createElement('span');
    title.className = 'text-body-3 font-weight-600 text-secondary';
    title.textContent = `${category} (#${CATEGORY_CHANNELS[category]})`;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'button button-sm bg-primary-1 border-primary-1 text-white hover-bg-primary-2';
    copyBtn.textContent = 'Copy';

    const pre = document.createElement('pre');
    pre.className = 'bg-base border border-subtle rounded-8 padding-12 text-body-2 text-primary overflow-auto margin-0';
    pre.style.minHeight = '80px';
    pre.style.maxHeight = '240px';
    const text = formatSection(items, language, customTitleInput.value, customSubtitleInput.value, emptyMessageInput.value);
    pre.textContent = text;

    const length = [...text].length;
    const overLimit = length > DISCORD_MESSAGE_LIMIT;
    const counter = document.createElement('div');
    counter.className = `text-body-3 margin-top-8 ${overLimit ? 'text-red-1' : 'text-secondary'}`;
    counter.textContent = `${length.toLocaleString()} / ${DISCORD_MESSAGE_LIMIT.toLocaleString()} characters${overLimit ? ' (over Discord limit, try disabling class colors)' : ''}`;

    copyBtn.addEventListener('click', () => copyText(pre.textContent, copyBtn));

    header.appendChild(title);
    header.appendChild(copyBtn);
    section.appendChild(header);
    section.appendChild(pre);
    section.appendChild(counter);
    return section;
  }

  function update() {
    outputSections.innerHTML = '';
    const groups = parseInventory(input.value, removeEmptyBox.checked, preserveColorsBox.checked, classCodesBox.checked, colorizeBox.checked, excludeMogBox.checked);
    const itemCount = countItems(groups);

    const showEmpty = emptyMessageInput.value.trim() !== '';
    for (const category of CATEGORY_ORDER) {
      const items = groups[category] || [];
      if (items.length === 0 && !showEmpty) continue;
      outputSections.appendChild(renderSection(category, items));
    }

    status.textContent = itemCount
      ? `${itemCount} item${itemCount === 1 ? '' : 's'} parsed`
      : '';
    status.className = 'text-body-3 margin-top-12 text-secondary';
  }

  function syncOptions() {
    saveOptions({
      removeEmpty: removeEmptyBox.checked,
      preserveColors: preserveColorsBox.checked,
      customTitle: customTitleInput.value,
      customSubtitle: customSubtitleInput.value,
      emptyMessage: emptyMessageInput.value,
      showClassCodes: classCodesBox.checked,
      colorizeClassCodes: colorizeBox.checked,
      excludeMogTickets: excludeMogBox.checked,
    });
  }

  function syncColorizeToggle() {
    if (!preserveColorsBox.checked) colorizeBox.checked = false;
    colorizeBox.disabled = !preserveColorsBox.checked;
  }

  input.addEventListener('input', () => {
    saveRawInput(input.value);
    update();
  });
  removeEmptyBox.addEventListener('change', () => {
    syncOptions();
    update();
  });
  preserveColorsBox.addEventListener('change', () => {
    syncColorizeToggle();
    syncLegendColors();
    syncOptions();
    update();
  });
  classCodesBox.addEventListener('change', () => {
    syncOptions();
    update();
  });
  colorizeBox.addEventListener('change', () => {
    syncLegendColors();
    syncOptions();
    update();
  });
  excludeMogBox.addEventListener('change', () => {
    syncOptions();
    update();
  });
  customTitleInput.addEventListener('input', () => {
    syncOptions();
    update();
  });
  customSubtitleInput.addEventListener('input', () => {
    syncOptions();
    update();
  });
  emptyMessageInput.addEventListener('input', () => {
    syncOptions();
    update();
  });

  loadSampleBtn.addEventListener('click', () => {
    input.value = SAMPLE_INVENTORY;
    saveRawInput(input.value);
    update();
  });

  // Restore saved options and raw input, or fall back to defaults / placeholder hint.
  const options = loadOptions();
  removeEmptyBox.checked = options.removeEmpty;
  preserveColorsBox.checked = options.preserveColors;
  classCodesBox.checked = options.showClassCodes;
  colorizeBox.checked = options.colorizeClassCodes;
  excludeMogBox.checked = options.excludeMogTickets;
  syncColorizeToggle();
  syncLegendColors();
  customTitleInput.value = options.customTitle;
  customSubtitleInput.value = options.customSubtitle;
  emptyMessageInput.value = options.emptyMessage;
  input.value = loadRawInput();
  update();
}

// ---------- Gear Recommendations ----------

const RECO_INSPECT_KEY = 'seven-sins-raid-tools.recommendations.inspect';
const RECO_CANDIDATES_KEY = 'seven-sins-raid-tools.recommendations.candidates';

const SAMPLE_INSPECT =
`GilgamEXP (Bard 52): skill 1: Minuet, skill 2: Mage's Ballad, ultimate: Hastega
GilgamEXP wears:
\`\`\`ansi
2H: \x1b[37mCritical Bronze Harp of Restoration\x1b[0m \x1b[32m(+1 HEAL, +4 CRIT)\x1b[0m
Helm: \x1b[37mSturdy Silk Cap of Insight\x1b[0m \x1b[32m(+4 INT, +45 HP)\x1b[0m
Chest: \x1b[37mCotton Robe\x1b[0m
Legs: \x1b[37mSturdy Silk Leggings of Wisdom\x1b[0m \x1b[32m(+1 WIS, +45 HP)\x1b[0m
\`\`\``;

const SAMPLE_CANDIDATES =
`Two-handed: Critical Silver Harp of Restoration (+2 HEAL, +6 CRIT)
Two-handed: Insightful Mythril Harp of Precision (+5 INT, +4 DEX)
Weapon: Stalwart Steel Sword of Strength (+5 STR, +11 DEF)
Shield: Stalwart Bronze Shield of Strength (+5 STR, +11 DEF)
Helm: Sturdy Iron Helm of Wisdom (+3 VIT, +20 HP)
Helm: Elusive Silk Cap of Wisdom (+2 WIS, +2 DODGE)
Chest: Fast Cotton Robe of Evasion (+2 ASPD, +2 DODGE)
Legs: Elusive Mage's Leggings of Slaying (+3 CRIT, +9 DODGE)`;

// Display order of recommendation sections.
const SLOT_ORDER = ['Main hand', 'Off-hand', 'Head', 'Body', 'Legs'];

// Optional label ("Weapon:", "Dye bag:") and the class tag that annotateItem
// inserts before the name ("[BLM WHM] ") are dropped before parsing; the slot
// always comes from the item type.
const GEAR_CLASS_TAG_RE = /^\[[^\]]*\]\s*/;
const GEAR_LABEL_RE = /^[A-Za-z0-9 -]+:\s*/;

const INSPECT_HEADER_RE = /^(.+?)\s+\(([^()]+?)\s+(\d+)\)/;

function loadRecoInputs() {
  try {
    return {
      inspect: localStorage.getItem(RECO_INSPECT_KEY) || '',
      candidates: localStorage.getItem(RECO_CANDIDATES_KEY) || '',
    };
  } catch {
    return { inspect: '', candidates: '' };
  }
}

function saveRecoInput(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors (private mode, quota, etc.).
  }
}

function resolveClassKey(text) {
  const target = text.trim().toLowerCase();
  for (const [key, cls] of Object.entries(CLASSES)) {
    if (key === 'all') continue;
    if (cls.name.toLowerCase() === target || cls.code.toLowerCase() === target) return key;
  }
  return null;
}

function analyzeGearItem(text) {
  const plain = stripDiscordCodes(text).trim();
  const name = plain.split(/\s+[\[(]/)[0].trim();
  const words = name.split(/\s+of\s+/i)[0].trim().split(/\s+/);
  const typeKey = words[words.length - 1].toLowerCase();
  // Material word sits before the type word; possessives like "Mage's" are
  // normalized so they match ladder keys ("mage").
  const materialKey = (words[words.length - 2] || '').toLowerCase().replace(/'s$/, '');
  const stats = {};
  const statRe = /([+-])\s*(\d+)\s+([A-Za-z][A-Za-z.]*)/g;
  let match;
  while ((match = statRe.exec(plain)) !== null) {
    const stat = match[3].toUpperCase();
    const value = parseInt(match[2], 10) * (match[1] === '-' ? -1 : 1);
    stats[stat] = (stats[stat] || 0) + value;
  }
  return { name, typeKey, materialKey, stats, twoHanded: ITEM_TYPES[typeKey]?.hands === 2 };
}

// Single parser for inspect output and item lists. Returns null for non-gear
// lines (headers, badges, consumables, "Dye bag: empty").
function parseGearLine(rawLine) {
  const line = stripDiscordCodes(rawLine).trim();
  if (!line || line.startsWith('```')) return null;
  const text = line.replace(GEAR_LABEL_RE, '').replace(GEAR_CLASS_TAG_RE, '');
  const item = analyzeGearItem(text);
  if (!Object.hasOwn(ITEM_TYPES, item.typeKey)) return null;
  return { slot: ITEM_TYPES[item.typeKey].slot, ...item };
}

function parseInspect(input) {
  const lines = input
    .split('\n')
    .map(line => stripDiscordCodes(line).trim())
    .filter(line => line !== '' && !line.startsWith('```'));
  const result = { classKey: null, className: null, level: null, equipped: [] };

  for (const line of lines) {
    const header = line.match(INSPECT_HEADER_RE);
    if (!header) continue;
    const classKey = resolveClassKey(header[2]);
    if (classKey) {
      result.classKey = classKey;
      result.className = CLASSES[classKey].name;
      result.level = parseInt(header[3], 10);
      break;
    }
  }

  for (const line of lines) {
    const item = parseGearLine(line);
    if (!item) continue;
    // Ninja dual-wield: a second one-handed weapon fills Off-hand.
    if (item.slot === 'Main hand' && !item.twoHanded && result.classKey === 'ninja' && result.equipped.some(e => e.slot === 'Main hand')) {
      item.slot = 'Off-hand';
    }
    result.equipped.push(item);
  }

  return result;
}

function parseCandidateList(input) {
  const candidates = [];
  for (const rawLine of input.split('\n')) {
    const item = parseGearLine(rawLine);
    if (item) candidates.push(item);
  }
  return candidates;
}

function classCanEquip(item, classKey) {
  const jobs = findItemJobs(item.name);
  return jobs.includes(classKey) || jobs.includes('all');
}

function materialTierFor(item) {
  const ladderKey = ITEM_TYPES[item.typeKey]?.ladder;
  if (!ladderKey) return 0;
  return MATERIAL_TIERS[ladderKey][item.materialKey] || 0;
}

// Priority tiers for a class: arrays of stat keys, highest priority first.
// Stats sharing a priority number are one tier.
function rankTiers(classKey) {
  const byPriority = new Map();
  for (const [stat, priority] of Object.entries(CLASSES[classKey]?.statPriority ?? {})) {
    if (!byPriority.has(priority)) byPriority.set(priority, []);
    byPriority.get(priority).push(stat);
  }
  return [...byPriority.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([, stats]) => stats);
}

// Rank components, compared lexicographically (earlier = higher priority):
// rarity tier, material tier, one component per priority tier, other stats.
function rankLabels(classKey) {
  return ['rarity', 'mat', ...rankTiers(classKey).map(stats => stats.join('/')), 'other'];
}

function zeroKey(classKey) {
  return new Array(rankLabels(classKey).length).fill(0);
}

function rankKey(item, classKey) {
  const tiers = rankTiers(classKey);
  const listed = new Set(tiers.flat());
  const key = [RARITY_TIERS[rarityOf(item.name)] ?? 0, materialTierFor(item)];
  for (const stats of tiers) {
    key.push(stats.reduce((sum, stat) => sum + (item.stats[stat] || 0), 0));
  }
  let other = 0;
  for (const [stat, value] of Object.entries(item.stats)) {
    if (!listed.has(stat)) other += value;
  }
  key.push(other);
  return key;
}

function compareKeys(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

// Signed difference of the first component that differs, labelled.
function describeDelta(key, base, labels) {
  for (let i = 0; i < key.length; i++) {
    const diff = key[i] - base[i];
    if (diff !== 0) return `${diff > 0 ? '+' : ''}${diff} ${labels[i]}`;
  }
  return '0';
}

function buildRecommendations(inspect, candidates, classKey) {
  const bySlot = new Map();
  let hiddenByClass = 0;
  let skippedSlot = 0;
  const labels = rankLabels(classKey);
  const isNinja = classKey === 'ninja';
  const mainHand = inspect.equipped.find(item => item.slot === 'Main hand');
  // Two-handed weapon in Main hand blocks Off-hand for non-Ninja classes.
  const offHandBlocked = !isNinja && mainHand?.twoHanded === true;

  for (const slot of SLOT_ORDER) {
    const equipped = inspect.equipped.find(item => item.slot === slot) || null;
    // Off-hand is always listed (even with nothing equipped) so candidates compare.
    if (!equipped && slot !== 'Off-hand') continue;
    bySlot.set(slot, {
      equipped,
      equippedKey: equipped ? rankKey(equipped, classKey) : zeroKey(classKey),
      rows: [],
      blocked: slot === 'Off-hand' && offHandBlocked,
    });
  }

  for (const candidate of candidates) {
    if (!classCanEquip(candidate, classKey)) {
      hiddenByClass++;
      continue;
    }
    // Ninja wields one-handed weapons in either hand.
    const slots = isNinja && candidate.slot === 'Main hand' && !candidate.twoHanded
      ? ['Main hand', 'Off-hand']
      : [candidate.slot];
    const key = rankKey(candidate, classKey);
    for (const slot of slots) {
      const entry = bySlot.get(slot);
      if (!entry) {
        skippedSlot++;
        continue;
      }
      if (entry.blocked) continue;
      entry.rows.push({
        item: candidate,
        key,
        delta: describeDelta(key, entry.equippedKey, labels),
        deltaSign: Math.sign(compareKeys(key, entry.equippedKey)),
      });
    }
  }

  for (const entry of bySlot.values()) {
    entry.rows.sort((a, b) => compareKeys(b.key, a.key));
  }

  return { bySlot, hiddenByClass, skippedSlot };
}

function formatStats(stats) {
  return Object.entries(stats)
    .map(([stat, value]) => `${value >= 0 ? '+' : ''}${value} ${stat}`)
    .join(', ');
}

function renderSlotSection(slot, entry) {
  const section = document.createElement('div');
  section.className = 'bg-sunken border border-subtle rounded-8 padding-12';

  const header = document.createElement('div');
  header.className = 'text-body-3 font-weight-600 text-secondary margin-bottom-8';
  header.textContent = entry.blocked
    ? `${slot} — blocked by two-handed weapon`
    : `${slot} — equipped: ${entry.equipped ? entry.equipped.name : 'no equipped item'} (key ${entry.equippedKey.join('/')})`;
  section.appendChild(header);

  if (entry.rows.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'text-body-3 text-muted';
    empty.textContent = entry.blocked ? 'No candidates: two-handed weapon in Main hand.' : 'No equippable items in this slot.';
    section.appendChild(empty);
    return section;
  }

  const table = document.createElement('table');
  table.className = 'width-100 text-body-2';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const label of ['Item', 'Material', 'Rarity', 'Stats', 'Score', 'Delta']) {
    const th = document.createElement('th');
    th.className = 'text-left text-body-3 font-weight-600 text-secondary padding-x-8 padding-y-4 border-bottom border-subtle';
    th.textContent = label;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  entry.rows.forEach((row, index) => {
    const tr = document.createElement('tr');
    const cellClass = 'padding-x-8 padding-y-4 border-bottom border-subtle';
    const isTop = index === 0 && row.deltaSign > 0;

    const itemCell = document.createElement('td');
    itemCell.className = cellClass + (isTop ? ' font-weight-600' : '');
    itemCell.textContent = row.item.name;

    const materialCell = document.createElement('td');
    materialCell.className = cellClass;
    materialCell.textContent = row.item.materialKey
      ? `${row.item.materialKey} (tier ${materialTierFor(row.item)})`
      : 'unknown';

    const rarityCell = document.createElement('td');
    rarityCell.className = cellClass;
    const rarity = rarityOf(row.item.name);
    rarityCell.textContent = rarity.charAt(0).toUpperCase() + rarity.slice(1);

    const statsCell = document.createElement('td');
    statsCell.className = cellClass;
    statsCell.textContent = formatStats(row.item.stats) || '—';

    const scoreCell = document.createElement('td');
    scoreCell.className = cellClass;
    scoreCell.textContent = row.key.join('/');

    const deltaCell = document.createElement('td');
    deltaCell.className = cellClass;
    deltaCell.textContent = row.delta;
    if (row.deltaSign > 0) deltaCell.classList.add('text-green-1');
    else if (row.deltaSign < 0) deltaCell.classList.add('text-red-1');
    else deltaCell.classList.add('text-muted');

    tr.append(itemCell, materialCell, rarityCell, statsCell, scoreCell, deltaCell);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  section.appendChild(table);
  return section;
}

function renderGearRecommendations(container) {
  const template = document.getElementById('tpl-gear-recommendations');
  const clone = template.content.cloneNode(true);
  container.appendChild(clone);

  // Collect references by data-ref attribute.
  const refs = {};
  container.querySelectorAll('[data-ref]').forEach(el => {
    refs[el.dataset.ref] = el;
  });

  const { 'inspect-input': inspectInput, 'candidates-input': candidatesInput, 'reco-results': results, 'reco-status': status, 'load-sample-inspect': loadInspectBtn, 'load-sample-candidates': loadCandidatesBtn } = refs;

  function update() {
    results.innerHTML = '';
    const inspect = parseInspect(inspectInput.value);
    const candidates = parseCandidateList(candidatesInput.value);

    if (inspectInput.value.trim() === '' && candidatesInput.value.trim() === '') {
      status.textContent = '';
      return;
    }

    if (!inspect.classKey) {
      status.textContent = 'Could not detect class from inspect output. Expected a header like "Name (Class 12)".';
      status.className = 'text-body-3 text-red-1';
      return;
    }

    status.className = 'text-body-3 text-secondary';

    if (inspect.equipped.length === 0) {
      status.textContent = 'No equipped gear found in inspect output.';
      return;
    }

    if (candidates.length === 0) {
      status.textContent = 'No items found in the item list. Expected lines like "Helm: item name (+1 STAT)".';
      return;
    }

    const { bySlot, hiddenByClass, skippedSlot } = buildRecommendations(inspect, candidates, inspect.classKey);

    for (const [slot, entry] of bySlot) {
      results.appendChild(renderSlotSection(slot, entry));
    }

    let upgradeSlots = 0;
    for (const entry of bySlot.values()) {
      if (entry.rows.length > 0 && entry.rows[0].deltaSign > 0) upgradeSlots++;
    }

    let message = `Class: ${inspect.className}${inspect.level !== null ? ` (level ${inspect.level})` : ''} — ${bySlot.size} slot${bySlot.size === 1 ? '' : 's'} compared, ${upgradeSlots} slot${upgradeSlots === 1 ? '' : 's'} with an upgrade available`;
    if (hiddenByClass) message += `, ${hiddenByClass} item${hiddenByClass === 1 ? '' : 's'} hidden (class cannot equip)`;
    if (skippedSlot) message += `, ${skippedSlot} skipped (slot not equipped)`;
    status.textContent = message;
  }

  inspectInput.addEventListener('input', () => {
    saveRecoInput(RECO_INSPECT_KEY, inspectInput.value);
    update();
  });
  candidatesInput.addEventListener('input', () => {
    saveRecoInput(RECO_CANDIDATES_KEY, candidatesInput.value);
    update();
  });
  loadInspectBtn.addEventListener('click', () => {
    inspectInput.value = SAMPLE_INSPECT;
    saveRecoInput(RECO_INSPECT_KEY, inspectInput.value);
    update();
  });
  loadCandidatesBtn.addEventListener('click', () => {
    candidatesInput.value = SAMPLE_CANDIDATES;
    saveRecoInput(RECO_CANDIDATES_KEY, candidatesInput.value);
    update();
  });

  const saved = loadRecoInputs();
  inspectInput.value = saved.inspect;
  candidatesInput.value = saved.candidates;
  update();
}

// Boot the app.
init();
