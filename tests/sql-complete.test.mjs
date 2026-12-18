import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestSql } from '../assets/sql-complete.js';

const tables = ['reels', 'channels', 'transmissions'];
const suggest = text => suggestSql(text, text.length, tables).items;

test('suggests starting commands and never FROM at the start', () => {
  assert.deepEqual(suggest('SE'), ['SELECT']);
  assert.deepEqual(suggest('FR'), []);
  assert.deepEqual(suggest('FROM'), []);
  assert.ok(suggest('').includes('SELECT'));
});

test('suggests clauses and tables in context', () => {
  assert.deepEqual(suggest('SELECT title FR'), ['FROM']);
  assert.deepEqual(suggest('SELECT * FROM re'), ['reels']);
  assert.deepEqual(suggest('SELECT * FROM reels WH'), ['WHERE']);
  assert.deepEqual(suggest('SELECT * FROM reels ORDER B'), ['BY']);
  assert.deepEqual(suggest('UPDATE reels SE'), ['SET']);
  assert.deepEqual(suggest('DELETE FR'), ['FROM']);
});

test('handles subqueries, comments and quoted text', () => {
  assert.deepEqual(suggest('SELECT * FROM (SE'), ['SELECT']);
  assert.deepEqual(suggest("SELECT 'FR"), []);
  assert.deepEqual(suggest('SELECT -- FR'), []);
  const sql = 'SELECT title FRom reels';
  const result = suggestSql(sql, 15, tables);
  assert.equal(sql.slice(result.start, result.end), 'FRom');
  assert.deepEqual(result.items, ['FROM']);
});
