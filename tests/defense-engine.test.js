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
assert.strictEqual(s.relinkWarning, false); // warning reflects the latest run only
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

// initial mmd-mp build creates .d files and links
sim = createLab('header');
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.files['app'].exists, true);
assert.strictEqual(s.dFiles['main.d'], 'main.o: main.c main.h\nmain.h:\n');
assert.strictEqual(s.dFiles['utils.d'], 'utils.o: utils.c\n');
assert.strictEqual(s.completed, false);

// edit header in mmd-mp -> only main.o recompiles + link, completes lab
const compilesBefore = s.metrics.compiles;
s = sim.dispatch({ type: 'edit', file: 'main.h' });
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.compiles, compilesBefore + 1);
assert.strictEqual(s.metrics.links, 2);
assert.strictEqual(s.completed, true);
const lastCmd = s.logs.filter(l => l.kind === 'cmd').slice(-2);
assert.ok(/main\.c/.test(lastCmd[0].text));
assert.ok(/app/.test(lastCmd[1].text));

// off mode: header edit does not rebuild and warns stale
sim = createLab('header');
s = sim.dispatch({ type: 'setSetting', key: 'depMode', value: 'off' });
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.dFiles['main.d'], undefined);
s = sim.dispatch({ type: 'edit', file: 'main.h' });
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.staleHeader, true);
assert.strictEqual(s.metrics.links, 1);
assert.strictEqual(s.completed, false);

// mmd only: deleting header gives make-level no-rule error
sim = createLab('header');
sim.dispatch({ type: 'setSetting', key: 'depMode', value: 'mmd' });
sim.dispatch({ type: 'make' });
const before = sim.getState().metrics;
sim.dispatch({ type: 'delete', file: 'main.h' });
s = sim.dispatch({ type: 'make' });
assert.ok(s.logs.some(l => l.kind === 'error' && /No rule to make target 'main\.h'/.test(l.text)));
assert.strictEqual(s.metrics.compiles, before.compiles);
assert.strictEqual(s.metrics.links, before.links);

// mmd-mp: deleting header reaches compiler error, no link
sim = createLab('header');
sim.dispatch({ type: 'make' });
const beforeMp = sim.getState().metrics;
sim.dispatch({ type: 'delete', file: 'main.h' });
s = sim.dispatch({ type: 'make' });
assert.ok(s.logs.some(l => l.kind === 'error' && /main\.h/.test(l.text)));
assert.strictEqual(s.metrics.links, beforeMp.links);
assert.strictEqual(s.metrics.compiles, beforeMp.compiles + 1);

// restore + clean removes .d
s = sim.dispatch({ type: 'restore', file: 'main.h' });
assert.strictEqual(s.files['main.h'].exists, true);
s = sim.dispatch({ type: 'make', target: 'clean' });
assert.deepStrictEqual(s.dFiles, {});
assert.strictEqual(s.files['main.o'].exists, false);
assert.strictEqual(s.files['app'].exists, true);
console.log('defense-engine header tests passed');

// guarded bonus: make -> make bonus -> make bonus is no-op and completes
sim = createLab('bonus');
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.links, 1);
assert.strictEqual(s.completed, false);
s = sim.dispatch({ type: 'make', target: 'bonus' });
assert.strictEqual(s.metrics.compiles, 2); // main.o + bonus.o through compile count
assert.strictEqual(s.metrics.links, 2);
s = sim.dispatch({ type: 'make', target: 'bonus' });
assert.strictEqual(s.metrics.links, 2);
assert.strictEqual(s.metrics.relinks, 0);
assert.strictEqual(s.completed, true);

// naive bonus always links on make bonus
sim = createLab('bonus');
sim.dispatch({ type: 'setSetting', key: 'bonusMode', value: 'naive' });
sim.dispatch({ type: 'make' });
sim.dispatch({ type: 'make', target: 'bonus' });
s = sim.dispatch({ type: 'make', target: 'bonus' });
assert.strictEqual(s.metrics.links, 3);
assert.strictEqual(s.metrics.relinks, 1);
assert.strictEqual(s.relinkWarning, true);
assert.strictEqual(s.completed, false);

// switching to guarded and running again clears the stale relink warning
s = sim.dispatch({ type: 'setSetting', key: 'bonusMode', value: 'guarded' });
s = sim.dispatch({ type: 'make', target: 'bonus' });
assert.strictEqual(s.relinkWarning, false);
assert.strictEqual(s.metrics.relinks, 1);

// editing bonus.c in guarded mode rebuilds bonus.o and links
sim = createLab('bonus');
sim.dispatch({ type: 'make' });
sim.dispatch({ type: 'make', target: 'bonus' });
const beforeEdit = sim.getState().metrics;
sim.dispatch({ type: 'edit', file: 'bonus.c' });
s = sim.dispatch({ type: 'make', target: 'bonus' });
assert.strictEqual(s.metrics.compiles, beforeEdit.compiles + 1);
assert.strictEqual(s.metrics.links, beforeEdit.links + 1);
assert.strictEqual(s.metrics.relinks, 0);

// archive lab: ar rcs, no repeat, bonus members, stale member retention
sim = createLab('archive');
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.archives, 1);
assert.deepStrictEqual(s.archiveMembers, ['ft_isalpha.o']);
assert.strictEqual(s.completed, false);
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.archives, 1);
assert.strictEqual(s.completed, true);
s = sim.dispatch({ type: 'make', target: 'bonus' });
assert.strictEqual(s.metrics.archives, 2);
assert.deepStrictEqual(s.archiveMembers, ['ft_isalpha.o', 'ft_bonus.o']);
s = sim.dispatch({ type: 'make', target: 'bonus' });
assert.strictEqual(s.metrics.archives, 2);
sim.dispatch({ type: 'edit', file: 'ft_isalpha.c' });
s = sim.dispatch({ type: 'make' });
assert.strictEqual(s.metrics.archives, 3);
assert.deepStrictEqual(s.archiveMembers, ['ft_isalpha.o', 'ft_bonus.o']);
s = sim.dispatch({ type: 'make', target: 'fclean' });
assert.strictEqual(s.files['libft.a'].exists, false);
assert.deepStrictEqual(s.archiveMembers, []);
console.log('defense-engine bonus/archive tests passed');
