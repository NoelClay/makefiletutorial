const assert = require('assert');
const State = require('../src/defense-state.js');

function memStorage(initial) {
  const map = Object.assign({}, initial || {});
  return {
    getItem: k => (k in map ? map[k] : null),
    setItem: (k, v) => { map[k] = String(v); },
    removeItem: k => { delete map[k]; },
  };
}

// corrupt/missing progress falls back to empty
let st = memStorage({ [State.STORAGE_KEYS.progress]: '{bad json' });
assert.deepStrictEqual(State.loadProgress(st), { completed: {} });

// throwing storage never throws
const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
assert.deepStrictEqual(State.loadProgress(throwing), { completed: {} });
assert.strictEqual(State.saveProgress(throwing, { completed: { a: true } }), false);

// markCompleted is immutable
let p = { completed: {} };
const p2 = State.markCompleted(p, 'stage-1-q1');
assert.deepStrictEqual(p, { completed: {} });
assert.deepStrictEqual(p2, { completed: { 'stage-1-q1': true } });
assert.deepStrictEqual(State.loadProgress(memStorage()), { completed: {} });

// readiness + badges
p = { completed: { a: true, b: true } };
assert.deepStrictEqual(State.computeReadiness(p, ['a', 'b', 'c']), { completedCount: 2, totalCount: 3, percent: 67 });
assert.deepStrictEqual(State.computeReadiness(p, ['a', 'a', 'b']), { completedCount: 2, totalCount: 2, percent: 100 });
assert.deepStrictEqual(State.computeBadges(p, [
  { id: 'first', items: ['a', 'b'] },
  { id: 'later', items: ['a', 'c'] },
]), ['first']);

// language fallback and save
assert.strictEqual(State.loadLang(memStorage({ [State.STORAGE_KEYS.lang]: 'fr' })), null);
assert.strictEqual(State.loadLang(throwing), null);
const ls = memStorage();
assert.strictEqual(State.saveLang(ls, 'ko'), true);
assert.strictEqual(State.loadLang(ls), 'ko');
console.log('defense-state tests passed');
