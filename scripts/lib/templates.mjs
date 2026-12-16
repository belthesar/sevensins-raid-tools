// Pure parsing and validation for templates/*.html and RENDERERS in app.js.
// No I/O here; scripts/build-templates.mjs supplies the file contents.

export const FILE_RE = /^\d{2}-([a-z0-9-]+)\.html$/;

const fail = msg => { throw new Error(msg); };
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? null;

// Keys of the RENDERERS object literal in app.js: one `'key': fn,` per line.
export function rendererKeys(js) {
  const block = js.match(/const RENDERERS = \{([\s\S]*?)\n\};/);
  if (!block) fail('RENDERERS object not found in app.js');
  const keys = [...block[1].matchAll(/^\s*'([a-z0-9-]+)':/gm)].map(m => m[1]);
  if (!keys.length) fail('RENDERERS in app.js has no keys');
  return keys;
}

// Page metadata from one template file: id from filename, tab label and renderer from root element.
export function pageFromTemplate(file, src) {
  const match = file.match(FILE_RE);
  if (!match) fail(`templates/${file}: name must match NN-name.html`);
  const rootTag = src.match(/^\s*<[a-zA-Z][^>]*>/)?.[0] ?? fail(`templates/${file}: no root element`);
  const name = attr(rootTag, 'data-tab') ?? fail(`templates/${file}: root needs data-tab="Label"`);
  if (/[<>"]/.test(name)) fail(`templates/${file}: data-tab must not contain < > "`);
  return { id: match[1], name, renderer: attr(rootTag, 'data-renderer') };
}

export function checkPages(pages) {
  const ids = new Set();
  const names = new Set();
  for (const { id, name } of pages) {
    if (ids.has(id)) fail(`duplicate page id "${id}"`);
    if (names.has(name)) fail(`duplicate tab label "${name}"`);
    ids.add(id);
    names.add(name);
  }
}

// Both directions: every renderer a page declares must exist in app.js,
// and every RENDERERS key must be declared by some page.
export function checkRenderers(pages, keys) {
  for (const page of pages) {
    if (page.renderer && !keys.includes(page.renderer)) {
      fail(`page "${page.id}" needs renderer "${page.renderer}": no RENDERERS key in app.js`);
    }
  }
  for (const key of keys) {
    if (!pages.some(page => page.renderer === key)) {
      fail(`RENDERERS key "${key}" in app.js has no template with data-renderer="${key}"`);
    }
  }
}
