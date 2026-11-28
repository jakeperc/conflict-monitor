// Tests for scripts/lib/meta-now.js (issue #30). Run: node scripts/test/meta-now.test.js
const assert = require('node:assert/strict');
const { parseBaseLastUpdate, effectiveNow, effectiveDateKey } = require('../lib/meta-now');

const cases = [];
const test = (name, fn) => cases.push([name, fn]);

test('parses the format the plan writes', () => {
  assert.equal(parseBaseLastUpdate('11/28/2026 · 05:30 EST'), '2026-11-28T05:30:00-05:00');
  assert.equal(parseBaseLastUpdate('07/08/2026 · 9:05 EDT'), '2026-07-08T09:05:00-04:00');
});

test('refuses to guess an unknown or missing time zone', () => {
  assert.equal(parseBaseLastUpdate('11/28/2026 · 05:30'), null);
  assert.equal(parseBaseLastUpdate('11/28/2026 · 05:30 XYZ'), null);
});

test('rejects malformed and impossible dates', () => {
  for (const s of ['', null, undefined, '2026-11-28', '02/31/2026 · 05:30 EST', '11/28/2026 · 25:00 EST']) {
    assert.equal(parseBaseLastUpdate(s), null, String(s));
  }
});

test('stale now: base_last_update wins (the 23-28 Nov 2026 case)', () => {
  const meta = { now: '2026-11-22T05:00:00-05:00', base_last_update: '11/28/2026 · 05:30 EST' };
  assert.equal(effectiveNow(meta), '2026-11-28T05:30:00-05:00');
  assert.equal(effectiveDateKey(meta), '2026-11-28');
});

test('current now is kept as written', () => {
  const meta = { now: '2026-11-28T05:30:00-05:00', base_last_update: '11/28/2026 · 05:30 EST' };
  assert.equal(effectiveNow(meta), meta.now);
  const later = { now: '2026-11-28T09:00:00-05:00', base_last_update: '11/28/2026 · 05:30 EST' };
  assert.equal(effectiveNow(later), later.now);
});

test('falls back to whichever field parses', () => {
  assert.equal(effectiveDateKey({ now: '2026-11-28T05:30:00-05:00' }), '2026-11-28');
  assert.equal(effectiveDateKey({ base_last_update: '11/28/2026 · 05:30 EST' }), '2026-11-28');
  assert.equal(effectiveDateKey({ now: 'garbage', base_last_update: 'garbage' }), '');
  assert.equal(effectiveDateKey(null), '');
});

test('the date key is the board-local date, not the UTC date', () => {
  // 21:30 EST is already the next day in UTC; the key must stay on the local day.
  assert.equal(effectiveDateKey({ base_last_update: '11/28/2026 · 21:30 EST' }), '2026-11-28');
});

let failed = 0;
for (const [name, fn] of cases) {
  try { fn(); console.log(`  ok  ${name}`); } catch (e) { failed += 1; console.error(`  FAIL ${name}\n       ${e.message}`); }
}
console.log(`meta-now: ${cases.length - failed}/${cases.length} passed`);
process.exit(failed ? 1 : 0);
