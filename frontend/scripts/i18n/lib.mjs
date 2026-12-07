// Shared translation logic for check.mjs (CI) and translate.mjs (local tool). No dependencies, Node 22+.
//
// basis.json stores, per language and key, the English text a translation was made from.
// A translation needs review when that text differs from the current English text, or is not recorded yet.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const MESSAGES_DIR = fileURLToPath(new URL('../../messages/', import.meta.url));
export const BASIS_FILE = fileURLToPath(new URL('./basis.json', import.meta.url));

/** { a: { b: 'x' } } -> { 'a.b': 'x' } */
export function flatten(obj, prefix = '') {
  return Object.fromEntries(
    Object.entries(obj).flatMap(([key, value]) =>
      typeof value === 'object' ? Object.entries(flatten(value, `${prefix}${key}.`)) : [[prefix + key, value]],
    ),
  );
}

/** Pure status of one language: keys missing in it and keys whose English text changed since translating. */
export function compare(en, translations, basis = {}) {
  const missing = [];
  const review = [];
  for (const [key, text] of Object.entries(en)) {
    if (!(key in translations)) missing.push(key);
    else if (basis[key] !== text) review.push(key);
  }
  return { missing, review };
}

/** Rebuilds `node` in the key order of `enNode`; keys unknown to English are kept at the end, empty objects dropped. */
export function ordered(enNode, node) {
  const enKeys = Object.keys(enNode);
  const keys = [...enKeys.filter((k) => k in node), ...Object.keys(node).filter((k) => !enKeys.includes(k))];
  const result = {};
  for (const key of keys) {
    const value = node[key];
    if (typeof value !== 'object') {
      result[key] = value;
      continue;
    }
    const child = ordered(typeof enNode[key] === 'object' ? enNode[key] : {}, value);
    if (Object.keys(child).length) result[key] = child;
  }
  return result;
}

function setPath(obj, key, value) {
  const parts = key.split('.');
  const last = parts.pop();
  let node = obj;
  for (const part of parts) node = typeof node[part] === 'object' ? node[part] : (node[part] = {});
  if (value === undefined) delete node[last];
  else node[last] = value;
}

function readJson(path) {
  const raw = readFileSync(path, 'utf8');
  return { data: JSON.parse(raw), eol: raw.includes('\r\n') ? '\r\n' : '\n' };
}

// Same format as the existing files (2 spaces, trailing newline, their line endings), so saving causes no noise diffs.
function writeJson(path, data, eol) {
  writeFileSync(path, (JSON.stringify(data, null, 2) + '\n').replace(/\n/g, eol));
}

function writeBasis(basis, en, eol) {
  const keys = Object.keys(en);
  const sorted = Object.fromEntries(
    Object.keys(basis)
      .sort()
      .map((code) => [code, Object.fromEntries(keys.filter((k) => k in basis[code]).map((k) => [k, basis[code][k]]))]),
  );
  writeJson(BASIS_FILE, sorted, eol);
}

/** Everything the CI check and the page need: English texts and per language its texts, basis and status. */
export function load() {
  const en = flatten(readJson(`${MESSAGES_DIR}en.json`).data);
  const basis = readJson(BASIS_FILE).data;
  const languages = {};
  for (const file of readdirSync(MESSAGES_DIR).sort()) {
    const code = file.replace(/\.json$/, '');
    if (code === file || code === 'en') continue;
    const translations = flatten(readJson(`${MESSAGES_DIR}${file}`).data);
    const own = basis[code] ?? {};
    languages[code] = { translations, basis: own, ...compare(en, translations, own) };
  }
  return { en, languages };
}

/**
 * Saves one translation and records the current English text as its basis.
 * Without `value` it only confirms that the existing translation still fits.
 * An empty `value` removes the translation, so the app falls back to English again.
 */
export function save(code, key, value) {
  const { en, languages } = load();
  if (!languages[code]) throw new Error(`Unknown language: ${code}`);
  if (!(key in en)) throw new Error(`Unknown key: ${key}`);
  if (value !== undefined && typeof value !== 'string') throw new Error('Value must be a string');
  if (value === undefined && !(key in languages[code].translations)) throw new Error(`Nothing to confirm: ${key}`);

  const remove = value !== undefined && value.trim() === '';
  if (value !== undefined) {
    const file = `${MESSAGES_DIR}${code}.json`;
    const enData = readJson(`${MESSAGES_DIR}en.json`).data;
    const { data, eol } = readJson(file);
    setPath(data, key, remove ? undefined : value);
    writeJson(file, ordered(enData, data), eol);
  }

  const { data: basis, eol } = readJson(BASIS_FILE);
  basis[code] ??= {};
  if (remove) delete basis[code][key];
  else basis[code][key] = en[key];
  writeBasis(basis, en, eol);
}

/** Records the current English text for every translation without a basis yet (e.g. keys a dev just added). */
export function stampNew() {
  const { en, languages } = load();
  const { data: basis, eol } = readJson(BASIS_FILE);
  let count = 0;
  for (const [code, { translations }] of Object.entries(languages)) {
    basis[code] ??= {};
    for (const key of Object.keys(translations)) {
      if (key in en && !(key in basis[code])) {
        basis[code][key] = en[key];
        count++;
      }
    }
  }
  writeBasis(basis, en, eol);
  return count;
}
