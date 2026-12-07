// node --test scripts/i18n/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, flatten, ordered } from './lib.mjs';

test('flatten turns nested messages into dotted keys', () => {
  assert.deepEqual(flatten({ a: { b: 'x', c: { d: 'y' } }, e: 'z' }), { 'a.b': 'x', 'a.c.d': 'y', e: 'z' });
});

test('compare finds missing keys and changed or unconfirmed English texts', () => {
  const en = { same: 'Hello', changed: 'Upload file', unconfirmed: 'New', missing: 'Bye' };
  const translations = { same: 'Hallo', changed: 'Bild hochladen', unconfirmed: 'Neu', orphan: 'Alt' };
  const basis = { same: 'Hello', changed: 'Upload picture' };
  assert.deepEqual(compare(en, translations, basis), { missing: ['missing'], review: ['changed', 'unconfirmed'] });
});

test('ordered follows the English key order, keeps unknown keys and drops empty objects', () => {
  const en = { a: 'x', b: { c: 'x', d: 'x' }, e: 'x' };
  const result = ordered(en, { e: '1', extra: '2', b: { d: '3', c: '4' }, empty: {}, a: '5' });
  assert.equal(JSON.stringify(result), JSON.stringify({ a: '5', b: { c: '4', d: '3' }, e: '1', extra: '2' }));
});
