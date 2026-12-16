import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { checkPages, checkRenderers, pageFromTemplate, rendererKeys } from '../scripts/lib/templates.mjs';

const root = path.resolve(import.meta.dirname, '..');

const APP_JS = `
const RENDERERS = {
  'inventory-parser': renderInventoryParser,
  'gear-recommendations': renderGearRecommendations,
};
`;

test('rendererKeys reads keys from the RENDERERS block', () => {
  assert.deepEqual(rendererKeys(APP_JS), ['inventory-parser', 'gear-recommendations']);
});

test('rendererKeys fails when app.js has no RENDERERS block', () => {
  assert.throws(() => rendererKeys('const tools = [];'), /RENDERERS object not found/);
});

test('rendererKeys fails when RENDERERS is empty', () => {
  assert.throws(() => rendererKeys('const RENDERERS = {\n};'), /no keys/);
});

test('pageFromTemplate takes id from filename and label and renderer from the root element', () => {
  const src = '<div data-tab="Inventory Parser" data-renderer="inventory-parser">\n  <p>x</p>\n</div>';
  assert.deepEqual(pageFromTemplate('01-inventory-parser.html', src), {
    id: 'inventory-parser',
    name: 'Inventory Parser',
    renderer: 'inventory-parser',
  });
});

test('pageFromTemplate sets renderer to null for static pages', () => {
  const page = pageFromTemplate('99-about.html', '<div data-tab="About">\n</div>');
  assert.equal(page.renderer, null);
});

test('pageFromTemplate ignores data-tab on a nested element', () => {
  const src = '<div class="x">\n  <p data-tab="Sneaky">x</p>\n</div>';
  assert.throws(() => pageFromTemplate('99-about.html', src), /root needs data-tab/);
});

test('pageFromTemplate rejects a filename without an order prefix', () => {
  assert.throws(() => pageFromTemplate('about.html', '<div data-tab="About">'), /must match NN-name\.html/);
});

test('pageFromTemplate rejects a label containing markup or quotes', () => {
  assert.throws(() => pageFromTemplate('99-about.html', '<div data-tab="A<b">'), /must not contain/);
});

test('checkPages rejects two templates with the same id', () => {
  const pages = [
    { id: 'about', name: 'About', renderer: null },
    { id: 'about', name: 'About Us', renderer: null },
  ];
  assert.throws(() => checkPages(pages), /duplicate page id "about"/);
});

test('checkPages rejects two templates with the same tab label', () => {
  const pages = [
    { id: 'a', name: 'Same', renderer: null },
    { id: 'b', name: 'Same', renderer: null },
  ];
  assert.throws(() => checkPages(pages), /duplicate tab label "Same"/);
});

test('checkRenderers passes when every declared renderer has a key and every key has a page', () => {
  const pages = [
    { id: 'inventory-parser', name: 'Inventory Parser', renderer: 'inventory-parser' },
    { id: 'about', name: 'About', renderer: null },
  ];
  assert.doesNotThrow(() => checkRenderers(pages, ['inventory-parser']));
});

test('checkRenderers fails when a template declares a renderer missing from app.js', () => {
  const pages = [{ id: 'inventory-parser', name: 'Inventory Parser', renderer: 'inventory-parsr' }];
  assert.throws(
    () => checkRenderers(pages, ['inventory-parser']),
    /page "inventory-parser" needs renderer "inventory-parsr"/,
  );
});

test('checkRenderers fails when app.js has a renderer key with no template', () => {
  const pages = [{ id: 'about', name: 'About', renderer: null }];
  assert.throws(
    () => checkRenderers(pages, ['ghost']),
    /RENDERERS key "ghost" in app.js has no template/,
  );
});

test('checkRenderers does not require a renderer key for static pages', () => {
  const pages = [{ id: 'about', name: 'About', renderer: null }];
  assert.doesNotThrow(() => checkRenderers(pages, []));
});

test('repo templates and app.js pass the same checks the build runs', async () => {
  const dir = path.join(root, 'templates');
  const files = (await readdir(dir)).filter(f => f.endsWith('.html')).sort();
  const pages = [];
  for (const file of files) {
    pages.push(pageFromTemplate(file, await readFile(path.join(dir, file), 'utf8')));
  }
  checkPages(pages);
  checkRenderers(pages, rendererKeys(await readFile(path.join(root, 'app.js'), 'utf8')));
});
