const assert = require('assert');
const { createLab } = require('../src/defense-engine.js');

// initial state
let sim = createLab('relink');
let s = sim.getState();
assert.strictEqual(s.files['main.o'].exists, false);
assert.deepStrictEqual(s.metrics, { compiles: 0, links: 0, archives: 0, relinks: 0 });

// first build compiles 2, links 1; second make is no-op and completes lab
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.compiles, 2);
assert.strictEqual(s.metrics.links, 1);
assert.ok(s.files['app'].exists);
assert.strictEqual(s.completed, false);
const logCountAfterFirst = s.logs.length;
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.compiles, 2);
assert.strictEqual(s.metrics.links, 1);
assert.strictEqual(s.logs.length > logCountAfterFirst, true);
assert.strictEqual(s.completed, true);

// editing a source rebuilds and links, not a relink
s = sim.dispatch({ type: 'edit', file: 'main.c' });
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.compiles, 3);
assert.strictEqual(s.metrics.links, 2);
assert.strictEqual(s.metrics.relinks, 0);
assert.strictEqual(s.relinkWarning, false);

// deleting app and rebuilding is legitimate, not a relink
s = sim.dispatch({ type: 'delete', file: 'app' });
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.links, 3);
assert.strictEqual(s.metrics.relinks, 0);

// phony $(NAME) causes relink on every make
sim = createLab('relink');
s = sim.dispatch({ type: 'make' });
s = sim.dispatch({ type: 'setSetting', key: 'phonyName', value: true });
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.links, 2);
assert.strictEqual(s.metrics.relinks, 1);
assert.strictEqual(s.relinkWarning, true);
assert.strictEqual(s.completed, false);

// clean/fclean/re
s = sim.dispatch({ type: 'make', target: 'clean' });
assert.strictEqual(s.files['main.o'].exists, false);
assert.strictEqual(s.files['app'].exists, true);
s = sim.dispatch({ type: 'make', target: 'fclean' });
assert.strictEqual(s.files['app'].exists, false);
s = sim.dispatch({ type: 'make', target: 're' });
assert.ok(s.files['app'].exists);
assert.strictEqual(s.metrics.compiles >= 4, true);

// reset restores fresh state
s = sim.dispatch({ type: 'reset' });
assert.strictEqual(s.completed, false);
assert.strictEqual(s.files['app'].exists, false);
assert.deepStrictEqual(s.metrics, { compiles: 0, links: 0, archives: 0, relinks: 0 });
console.log('defense-engine relink tests passed');
