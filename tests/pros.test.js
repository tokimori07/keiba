const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/pros.js');

const race = (id, grade, horses, pros) => ({ race_id: id, grade, horses, pros });
const H = (place, pop, winPay = 0, placePay = 0) => ({ place, pop, winPay, placePay });

const races = [
  race('r1', 'G1', { 1: H(1, 3, 520, 180), 2: H(2, 1, 0, 120), 3: H(5, 8) },
    [{ id: 'a', name: 'A', marks: { 1: '◎', 2: '○' } }, { id: 'b', name: 'B', marks: { 2: '◎', 3: '▲' } }, { id: 'c', name: 'C', marks: { 2: '◎' } }]),
  race('r2', 'G3', { 1: H(3, 6, 0, 400), 2: H(1, 1, 330, 140), 3: H(9, 10) },
    [{ id: 'a', name: 'A', marks: { 3: '◎' } }, { id: 'b', name: 'B', marks: { 1: '◎', 2: '○' } }]),
];

test('予想家ごとの◎の成績', () => {
  const r = P.rank(races);
  const a = r.pros.find((x) => x.id === 'a'), b = r.pros.find((x) => x.id === 'b');
  assert.strictEqual(a.races, 2); assert.strictEqual(a.n, 2);
  assert.strictEqual(a.win, 1); assert.strictEqual(a.winRoi, 520 / 200);
  assert.strictEqual(b.top3, 2);                    // r1の2番(2着)・r2の1番(3着)
  assert.strictEqual(b.anaN, 1); assert.strictEqual(b.anaTop3, 1);  // 6番人気の3着
  assert.strictEqual(b.markTop3, 3 / 4);            // 印4つのうち3着内3つ
});

test('1番人気・みんなの本命・自分の◎', () => {
  const r = P.rank(races, { mine: { r1: 1, r2: 3 } });
  assert.strictEqual(r.fav.n, 2); assert.strictEqual(r.fav.top3, 2);
  assert.strictEqual(P.consensus(races[0]).no, 2);  // ◎が2人
  assert.strictEqual(r.mine.win, 1); assert.strictEqual(r.mine.n, 2);
});

test('G1だけに絞る', () => {
  const r = P.rank(races, { grade: 'G1' });
  assert.strictEqual(r.races, 1);
  assert.strictEqual(r.pros.find((x) => x.id === 'a').n, 1);
});
