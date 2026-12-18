# 42 Defense Story Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a bilingual (EN/KO) interactive "42 Defense Story" to the Makefile Tutorial site, with four browser Make simulator labs, defense quizzes, saved progress/badges, and accurate 42-ready templates.

**Architecture:** Keep the existing Metalsmith static site. Add two independent content pages (`42-defense.html`, `42-defense.ko.html`) with shared UMD vanilla-JS modules: a deterministic mini Make simulator, a progress/storage helper, localized quiz/UI data, and a DOM app. Layout gains language-aware chrome, header navigation, and a persisted EN/KO toggle. Global copy buttons are added to `src/index.js`.

**Tech Stack:** Metalsmith 2, EJS layout, SCSS (`node-sass` via existing toolchain), vanilla JS (ES5-compatible enough for the existing site; no new runtime dependencies), Node `assert` tests.

**Spec:** `specs/2026-12-18-42-defense-story-design.md`

## Global Constraints

- Do not translate or restructure the existing `src/index.md` tutorial content; only add a small discovery link to the 42 Defense Story.
- Use vanilla JS/CSS; no external services, CDNs, frameworks, analytics, or new npm runtime dependencies.
- English page is `/42-defense.html` (default); Korean page is `/42-defense.ko.html`; direct URLs never auto-redirect.
- `DefenseEngine` simulator is scenario-based, deterministic, and must not claim to be a full GNU Make parser.
- `localStorage` progress key: `defense-progress-v1`; language key: `defense-lang`; progress is shared across languages.
- Progress items are saved per question (`stage-1-q1`) and per lab (`lab-relink`); badges are derived, not stored.
- 42 templates use `CC := cc`, `CFLAGS := -Wall -Wextra -Werror`, flat source files at project root; state in content that the subject PDF takes priority.
- No `.PHONY: $(NAME)`; safe bonus pattern uses `BONUS=1` recursive `$(MAKE)`; `clean` removes `ALL_OBJS` and all `.d` files.
- Keep code indentation tabs in Makefile code blocks; the existing `build.js` converts 4-space runs to tabs.
- Run the Node test suite with Node 12-compatible syntax (avoid optional chaining, nullish coalescing, etc. in new JS if targeting Node 12; browsers are modern enough for baseline ES2017 features, but keep code simple and broadly compatible).
- Do not commit generated `docs/` changes until the final integration task, except when explicitly regenerating in Task 8.

## Review Focus

- **Blocked or corrupt `localStorage`:** progress/language helpers and the page must load with empty state and never throw when storage access throws or contains invalid JSON. Covered in Task 4 tests and Task 8 browser check.
- **Missing/mismatched EN/KO translation keys or invalid quiz data:** every visible string and quiz answer must exist in both languages; data validation must fail fast. Covered in Task 5 tests.
- **Invalid simulator action sequences:** editing a deleted header, deleting targets, switching lab modes mid-state, and resetting must never crash or produce impossible state. Covered in Tasks 1–3 tests and Task 6 rendering.
- **Invalid stored language/direct URL:** `defense-lang` containing an unknown value falls back to English/normal behavior, direct Korean URL stays Korean, and no redirect loop occurs. Covered in Task 4 tests and Task 8 checks.
- **Generated asset paths and copy behavior:** pages must load `/defense.css` and their scripts from the built `docs/` root, and copy buttons must not break pages/snippets without code. Covered in Task 7/8 build and browser checks.

## Pre-flight (before Task 1)

- [ ] **Install/verify the historical build toolchain (do not change `package.json` dependency ranges):**
  - Run: `source ~/.nvm/nvm.sh && nvm install 12.22.12 && nvm use 12.22.12`
  - Ensure yarn 1.x is available: `npm install -g yarn@1.22.22` (if `yarn --version` is unavailable)
  - Run: `yarn install --frozen-lockfile`
  - Run: `yarn build`
  - Expected: build completes; `docs/index.html` exists. If the pre-existing `docs/` changes from a clean build, note it and restore unrelated generated changes before starting tasks (`git checkout -- docs`).
- [ ] **Verify actual GNU Make behavior for template expectations** in `/tmp/opencode` (LC_ALL=C): no-relink `make`, header `touch` rebuild, `-MP` vs no-`-MP` header deletion, guarded `make bonus` twice, `ar rcs` library. Expected outcomes are encoded in Tasks 2, 3, and 7.

---

### Task 1: Simulator engine core + Relink Lab

**Files:**
- Create: `src/defense-engine.js`
- Create: `tests/defense-engine.test.js`

**Interfaces:**
- UMD module exports `DefenseEngine` (browser global) / `module.exports` (Node) with:
  - `createLab(labId: 'relink' | 'header' | 'bonus' | 'archive'): Lab`
  - `Lab.getState(): Snapshot` — returns a deep-cloned snapshot.
  - `Lab.dispatch(action: Action): Snapshot` — mutates internal state, returns fresh snapshot.
- `Snapshot` shape (common fields always present):
  ```js
  {
    labId: string,
    files: { [path: string]: { exists: boolean, mtime: number | null } },
    settings: object,
    logs: Array<{ kind: 'cmd' | 'info' | 'error' | 'success', text: string }>,
    metrics: { compiles: number, links: number, archives: number, relinks: number },
    archiveMembers: string[],
    dFiles: { [path: string]: string },
    staleHeader: boolean,
    completed: boolean,
    relinkWarning: boolean
  }
  ```
- Action forms used across labs:
  - `{ type: 'make', target?: 'all' | 'bonus' | 'clean' | 'fclean' | 're' }` (default `'all'`)
  - `{ type: 'edit', file: string }`
  - `{ type: 'delete', file: string }`
  - `{ type: 'restore', file: string }`
  - `{ type: 'setSetting', key: string, value: any }`
  - `{ type: 'reset' }`
- Relink lab initial files: `main.c` exists (mtime 1), `utils.c` exists (mtime 1); `main.o`, `utils.o`, `app` missing. `settings: { phonyName: false }`. Rules: objects compile from matching `.c`; `app` links from `main.o utils.o` with `cc -Wall -Wextra -Werror main.o utils.o -o app`; compile command `cc -Wall -Wextra -Werror -c <src> -o <obj>`. `make` default target `all` depends on `app`. `clean` removes only `.o`; `fclean` also removes `app`; `re` runs `fclean` then default build.
- Relink completion: with `phonyName === false`, after at least one successful build/link, a subsequent `make` performs zero compile/link commands. `phonyName === true` makes `app` phony so every `make` links even when up to date.
- Relink detection: a link is a relink if `app` already existed before the link, no input source mtime changed since the previous link, and `app` was not deleted by the user/clean since that link. On relink, increment `metrics.relinks` and set `relinkWarning = true`; `metrics.links` counts all link executions.

- [ ] **Step 1: Write failing tests** in `tests/defense-engine.test.js` with `node:assert` (Node 12-compatible: use `require('assert')`, not `node:assert`). Include at least:
  ```js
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
  ```
- [ ] **Step 2: Run test to verify it fails**
  - Run: `node tests/defense-engine.test.js`
  - Expected: failure because `src/defense-engine.js` does not exist.
- [ ] **Step 3: Implement UMD `src/defense-engine.js`**
  - Build shared helper internals: clock increment, file existence/mtime update, log append, command/counter tracking, `getState` deep clone, action validation, rule traversal for object/link recipes, target `all` semantics (`make` on no-op logs `make: Nothing to be done for 'all'.` as `info`), clean/fclean/re handling, relink signature detection using input source mtimes.
  - `createLab` temporarily throws/returns a clear error for non-`relink` labs until Tasks 2–3 implement them (e.g. `throw new Error('Unknown lab: ' + labId)` is acceptable in Task 1 tests only for unknown IDs; for known future IDs can also throw until implemented).
  - Use ES5/ES2015 syntax safe for Node 12 (`const`/`let`, no optional chaining).
- [ ] **Step 4: Run tests and syntax check**
  - Run: `node tests/defense-engine.test.js && node --check src/defense-engine.js`
  - Expected: `defense-engine relink tests passed` and exit 0.
- [ ] **Step 5: Commit**
  - `git add src/defense-engine.js tests/defense-engine.test.js && git commit -m "feat: add mini Make simulator engine with relink lab"`

---

### Task 2: Header Lab (`-MMD` / `-MP`)

**Files:**
- Modify: `src/defense-engine.js`
- Modify: `tests/defense-engine.test.js`

**Interfaces:**
- `createLab('header')` initial files: `main.c` exists, `utils.c` exists, `main.h` exists (all mtime 1); `main.o`, `utils.o`, `app` missing. `main.c` includes `main.h`; `utils.c` does not. `settings: { depMode: 'mmd-mp' }` where values are `'off' | 'mmd' | 'mmd-mp'`.
- Compile commands include flags matching the mode:
  - `off`: `cc -Wall -Wextra -Werror -c main.c -o main.o`
  - `mmd`: `cc -MMD -Wall -Wextra -Werror -c main.c -o main.o`
  - `mmd-mp`: `cc -MMD -MP -Wall -Wextra -Werror -c main.c -o main.o`
- Generated `.d` files (after a successful compile of each object):
  - `off`: no `.d` files.
  - `mmd`: `main.d` = `main.o: main.c main.h\n`; `utils.d` = `utils.o: utils.c\n`.
  - `mmd-mp`: `main.d` = `main.o: main.c main.h\nmain.h:\n`; `utils.d` = `utils.o: utils.c\n`.
- Header behavior:
  - `mmd`/`mmd-mp` with existing `main.h`: `main.o` depends on `main.h`; editing `main.h` then `make` recompiles only `main.o` (not `utils.o`) and links `app`; sets `staleHeader = false`.
  - `off`: editing `main.h` then `make` performs no commands, sets `staleHeader = true` while `main.h` mtime > `main.o` mtime (and `main.o` exists).
  - `mmd` with deleted `main.h`: `make` logs an `error` containing `No rule to make target 'main.h'`, performs no compile/link.
  - `mmd-mp` with deleted `main.h`: `make` attempts compiling `main.o` then logs an `error` containing missing header (`main.h`) and performs no link. (Matches verified GNU Make: dummy rule lets make invoke the compiler; compiler then fails because `main.c` includes the missing header.)
  - `delete`/`restore` apply to `file` from action; `edit` on a missing file is a no-op. `clean` removes `.o` and `.d` files but keeps `app`. `fclean` removes `app` too; `re` does `fclean` then `all`.
- Header completion: `settings.depMode === 'mmd-mp'` and after `edit` of `main.h`, a `make` successfully recompiled `main.o` and linked `app`. Once achieved, keep `completed = true`.
- `metrics.compiles` increments when a compile command is attempted, including one that fails because a header is missing.
- `staleHeader` is false when `depMode !== 'off'` or when `main.h`/`main.o` state doesn't match the stale condition.

- [ ] **Step 1: Add failing tests** to `tests/defense-engine.test.js` for:
  ```js
  // initial mmd-mp build creates .d files and links
  let sim = createLab('header');
  let s = sim.dispatch({ type: 'make' });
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
  ```
  Note: fix the compile command spec above so it is `cc -MMD -MP -Wall -Wextra -Werror -c main.c -o main.o` (one `-Wextra`).
- [ ] **Step 2: Run test to verify it fails**
  - Run: `node tests/defense-engine.test.js`
  - Expected: failure at header lab creation/assertions.
- [ ] **Step 3: Implement header lab in `src/defense-engine.js`**
  - Add dependency resolution by mode, `.d` file generation/removal, `delete`/`restore`/`edit` semantics, stale detection, completion flag, and errors. Reuse core clock/log/command helpers.
- [ ] **Step 4: Run tests and syntax check**
  - Run: `node tests/defense-engine.test.js && node --check src/defense-engine.js`
  - Expected: relink and header test messages, exit 0.
- [ ] **Step 5: Commit**
  - `git add src/defense-engine.js tests/defense-engine.test.js && git commit -m "feat: add header dependency lab to simulator"`

---

### Task 3: Bonus Lab + Archive Lab

**Files:**
- Modify: `src/defense-engine.js`
- Modify: `tests/defense-engine.test.js`

**Interfaces:**
- `createLab('bonus')` initial files: `main.c`, `bonus.c` exist (mtime 1); `main.o`, `bonus.o`, `app` missing. `settings: { bonusMode: 'guarded' }` values `'guarded' | 'naive'`.
  - `make` default (`all`): compiles missing/outdated `main.o`; links `app` from `['main.o']` if needed.
  - Guarded `make` target `bonus`: behaves like `$(MAKE) BONUS=1 app`: compiles `main.o`/`bonus.o` as needed; links `app` from `['main.o','bonus.o']` if needed. Log may include an info line for submake; commands must be realistic. Second consecutive `make bonus` with no source edits runs zero commands and sets completion when guarded.
  - Naive `make` target `bonus`: compiles `bonus.o` if needed; always links `app` from `['main.o','bonus.o']` because no `bonus` file is created; never completes the lab.
  - `clean` removes `main.o bonus.o`; `fclean` removes those and `app`; `re` does `fclean` then `all`. `edit` works on `.c` files.
  - Completion: guarded mode and a `make bonus` invocation performs zero commands after a previous successful `make bonus` (track a flag after first bonus run).
- `createLab('archive')` initial files: `ft_isalpha.c`, `ft_bonus.c` exist; `ft_isalpha.o`, `ft_bonus.o`, `libft.a` missing. No settings required.
  - `make` (`all`) compiles `ft_isalpha.o` as needed and runs `ar rcs libft.a ft_isalpha.o` when `libft.a` missing or older than `ft_isalpha.o`; second `make` no-op and completes lab.
  - `make` target `bonus` compiles `ft_bonus.o` as needed and runs `ar rcs libft.a ft_isalpha.o ft_bonus.o` when archive needs update. `archiveMembers` reflects members: `ar rcs` adds/updates listed object members and retains existing members not mentioned in a later invocation (real `ar` behavior). Removing all via `fclean` clears `archiveMembers`.
  - `clean` removes both `.o` files, keeps `libft.a` and `archiveMembers`; `fclean` removes archive too and resets `archiveMembers`; `re` does `fclean` then `all`.
  - Completion: archive exists and a subsequent `make` executes zero commands.
- Metrics: each compile increments `metrics.compiles`; each `app` link increments `metrics.links`; each `ar` run increments `metrics.archives`; relink detection/increments use same rule as Task 1 (app existed + no input mtime change since previous link).

- [ ] **Step 1: Add failing tests** covering:
  ```js
  // guarded bonus: make -> make bonus -> make bonus is no-op and completes
  let sim = createLab('bonus');
  let s = sim.dispatch({ type: 'make' });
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
  ```
- [ ] **Step 2: Run test to verify it fails**
  - Run: `node tests/defense-engine.test.js`
  - Expected: failure on `createLab('bonus')` / archive assertions.
- [ ] **Step 3: Implement bonus and archive labs** in `src/defense-engine.js`, sharing rule/step helpers from Tasks 1–2. Ensure `metrics.compiles` count for first guarded sequence matches tests (main.c + bonus.c = 2; note existing test sequence calls make all first -> main.o compiled once, then bonus compiles bonus.o -> total 2).
- [ ] **Step 4: Run tests and syntax check**
  - Run: `node tests/defense-engine.test.js && node --check src/defense-engine.js`
  - Expected: all engine test groups pass.
- [ ] **Step 5: Commit**
  - `git add src/defense-engine.js tests/defense-engine.test.js && git commit -m "feat: add bonus and archive labs to simulator"`

---

### Task 4: Progress/Storage helper + global copy buttons

**Files:**
- Create: `src/defense-state.js`
- Create: `tests/defense-state.test.js`
- Modify: `src/index.js`
- Modify: `src/main.scss`

**Interfaces:**
- `src/defense-state.js` UMD export `DefenseState`:
  - `STORAGE_KEYS = { progress: 'defense-progress-v1', lang: 'defense-lang' }`
  - `loadProgress(storage): { completed: { [id: string]: true } }` — safely returns fresh empty state on null storage, throwing storage, invalid JSON, non-object, or invalid `completed` shape; only preserves entries with boolean true value.
  - `saveProgress(storage, progress): boolean`
  - `markCompleted(progress, itemId): Progress` — returns a new object with `completed[itemId] = true` (does not mutate input).
  - `resetProgress(storage): { completed: {} }` — removes/saves empty progress as appropriate.
  - `computeReadiness(progress, itemIds: string[]): { completedCount: number, totalCount: number, percent: number }` — deduplicates item IDs; `percent = totalCount ? Math.round(completedCount / totalCount * 100) : 0`.
  - `computeBadges(progress, badgeDefs: Array<{id:string, items:string[]}>): string[]` — returns IDs whose every item is complete; preserves definition order.
  - `loadLang(storage): 'en' | 'ko' | null`
  - `saveLang(storage, lang: 'en' | 'ko'): boolean`
- Copy buttons in `src/index.js`:
  - On `DOMContentLoaded`, enhance each `.content pre` that contains a `code` element with a `<button type="button" class="copy-button" aria-label="...">`.
  - Text uses `Copy` / `Copied` on English pages and `복사` / `복사됨` when `document.documentElement.lang === 'ko'`.
  - On click: use `navigator.clipboard.writeText(code.innerText)` if available; otherwise create a temporary textarea, select it, and call `document.execCommand('copy')`. Show copied state for ~1500 ms; restore on failure.
  - Must not break existing TOC active-link logic or pages with no code blocks.
  - Also on `DOMContentLoaded`, if `#nav-42-link` exists, read `localStorage.getItem('defense-lang')` inside `try/catch`; if the value is `'ko'`, set its `href` to `/42-defense.ko.html`; otherwise leave the default `/42-defense.html`. No redirects.
- Styles in `src/main.scss`: add `.copy-button` positioning (relative `pre`), accessible focus, hover, small pill button, no layout shift.

- [ ] **Step 1: Write failing state tests** in `tests/defense-state.test.js`:
  ```js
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
  ```
- [ ] **Step 2: Run test to verify it fails**
  - Run: `node tests/defense-state.test.js`
  - Expected: `Cannot find module '../src/defense-state.js'`.
- [ ] **Step 3: Implement `src/defense-state.js`**
- [ ] **Step 4: Run state tests**
  - Run: `node tests/defense-state.test.js && node --check src/defense-state.js`
  - Expected: pass.
- [ ] **Step 5: Implement copy buttons and nav language preference** in `src/index.js` and `.copy-button` styles in `src/main.scss`; run `node --check src/index.js`.
- [ ] **Step 6: Commit**
  - `git add src/defense-state.js tests/defense-state.test.js src/index.js src/main.scss && git commit -m "feat: add defense progress state and code copy buttons"`

---

### Task 5: Bilingual UI strings + quiz bank + data validation tests

**Files:**
- Create: `src/defense-data.js`
- Create: `tests/defense-data.test.js`

**Interfaces:**
- `src/defense-data.js` UMD export `DefenseData` with:
  - `strings: { en: {...}, ko: {...} }` containing every UI label used by `42-defense.js` (lab controls, metrics labels, progress/readiness, badges labels/descriptions, quiz labels/feedback, reset confirm, mobile language/section labels, log panel title, settings labels, etc.). Same nested key set in both languages.
  - `stages: Array<{ id: string, labId: string | null, badge: string | null, items: string[] }>`:
    - `stage-1`: `['lab-relink', 'stage-1-q1', 'stage-1-q2', 'stage-1-q3']`
    - `stage-2`: `['lab-header', 'stage-2-q1', 'stage-2-q2', 'stage-2-q3']`
    - `stage-3`: `['lab-bonus', 'stage-3-q1', 'stage-3-q2', 'stage-3-q3']`
    - `stage-4`: `['lab-archive', 'stage-4-q1', 'stage-4-q2', 'stage-4-q3']`
    - `stage-5`: `['final-boss-q1', ..., 'final-boss-q8']`
  - `quizzes: { 'stage-1': { items: [...] }, 'stage-2': ..., 'stage-3': ..., 'stage-4': ..., 'final-boss': { items: [...] } }`, each item `{ id, answer: number, en: { prompt, options: string[], explain }, ko: { prompt, options: string[], explain } }`.
  - `badges: Array<{ id, items: string[] }>`:
    - `relink-slayer` = stage-1 items; `header-hunter` = stage-2 items; `bonus-breaker` = stage-3 items; `archive-keeper` = stage-4 items; `42-survivor` = all stage 1–5 items.
  - `allItemIds: string[]` — flattened unique items in display order (used by readiness).
- Quiz content requirements (3 per stage, 8 final boss):
  - Stage 1: which target must never be `.PHONY` (`$(NAME)`), why second `make` does nothing (target newer than prereqs/timestamps), automatic variable meanings (`$@`, `$<`, `$^`).
  - Stage 2: what `-MP` adds (dummy targets for headers), what `.d` file contains (Make rules/dependencies, generated by `-MMD`), why `-include` (missing `.d` on first build ignored) / what happens touching header.
  - Stage 3: why naive bonus relinks (no `bonus` file/phony-like target so recipe runs every time), how guarded pattern avoids second `make bonus` relink (conditional submake with `BONUS=1` only relinks when deps changed), what `clean` must remove (bonus objects and `.d` files).
  - Stage 4: `ar rcs` flags meaning (`r` insert/replace, `c` create, `s` symbol index => no separate `ranlib` needed), why `fclean` deletes archive, what happens to archive member list if a source is removed from SRCS without rebuilding clean (stale member remains until `fclean`/`re`).
  - Final Boss: 8 rapid-fire scenario questions covering timestamps/no source change, touch header with deps, deleting header with vs without `-MP` (`No rule to make target ...`), `.PHONY: clean` when a file named `clean` exists, `:=` vs `=`, `$?`, `re: fclean all`, `$(MAKE)` (flags/jobserver recursion), `.PHONY: $(NAME)` danger, and correct `-Wall -Wextra -Werror` flags. (8 questions; cover 8 of these, prioritize all core traps.)
- Localize all quiz prompts/options/explanations and UI strings into natural Korean.

- [ ] **Step 1: Write failing data validation tests** in `tests/defense-data.test.js`:
  - Load `DefenseData`; assert `stages` has 5 entries; each quiz in `quizzes` has items; stage 1–4 have 3 items each; `final-boss` has 8.
  - Assert all question IDs unique; `answer` integer in `[0, options.length)` for both `en` and `ko`; `en.options.length === ko.options.length`; prompt/explain/options non-empty strings.
  - Assert recursive key sets of `strings.en` and `strings.ko` match and no empty strings.
  - Assert every `itemId` in `allItemIds` appears exactly once in `stages` items; every quiz item id matches its stage items; each badge's items are valid item IDs; `42-survivor` includes all items.
  - Run: `node tests/defense-data.test.js`; expected fail (module missing).
- [ ] **Step 2: Author `src/defense-data.js`** with both locale dictionaries, quiz bank, stages, badges, `allItemIds`. Use nested object literal; UMD wrapper.
- [ ] **Step 3: Run tests**
  - Run: `node tests/defense-data.test.js && node --check src/defense-data.js`
  - Expected: pass.
- [ ] **Step 4: Commit**
  - `git add src/defense-data.js tests/defense-data.test.js && git commit -m "feat: add bilingual defense strings and quiz bank"`

---

### Task 6: Interactive DOM app (`src/42-defense.js`)

**Files:**
- Create: `src/42-defense.js`

**Interfaces:**
- Uses globals `DefenseEngine`, `DefenseState`, `DefenseData` loaded by layout before this script.
- Page language: `document.documentElement.lang === 'ko' ? 'ko' : 'en'`.
- Progress storage acquisition must catch `window.localStorage` access exceptions and pass a safe no-op/null storage to `DefenseState` helpers.
- Expected DOM hooks (to be provided by layout/pages in Tasks 7–8):
  - `[data-defense-readiness]`, `[data-defense-progress-fill]`, `[data-defense-badges]`, `[data-defense-reset]`
  - `[data-lab="relink"]`, `[data-lab="header"]`, `[data-lab="bonus"]`, `[data-lab="archive"]`
  - `[data-quiz="stage-1"]`, `[data-quiz="stage-2"]`, `[data-quiz="stage-3"]`, `[data-quiz="stage-4"]`, `[data-quiz="final-boss"]`
  - `[data-lang-toggle]`
- Host element class contract for styles: render lab root `.defense-lab-widget`, status banner `.lab-status`, file chips `.lab-files`, controls `.lab-controls`, log panel `.lab-log` (with `aria-live="polite"`), settings `.lab-settings`, d-file panel `.lab-dfile`, archive list `.lab-archive-members`; quiz root `.defense-quiz-widget`, question `.quiz-item`, option button `.quiz-option`, feedback `.quiz-feedback`.
- Lab controls (localized labels from `DefenseData.strings[lang]`):
  - **relink**: edit `main.c`/`utils.c`; `make`; `clean`; `fclean`; delete `app`; toggle `phonyName` sabotage.
  - **header**: `depMode` selector (`off`, `mmd`, `mmd-mp`); edit `main.c`/`main.h`; delete/restore `main.h`; `make`; `clean`; show `main.d` preview and stale warning.
  - **bonus**: `bonusMode` selector (`guarded`, `naive`); edit `main.c`/`bonus.c`; `make`; `make bonus`; `fclean`; show link/relink counts and warning.
  - **archive**: edit `ft_isalpha.c`/`ft_bonus.c`; `make`; `make bonus`; `fclean`; show `libft.a` member list.
- On lab action: dispatch, re-render that lab from snapshot, if `state.completed` mark `lab-<labId>` complete and update progress UI.
- Quiz rendering: for each `[data-quiz]`, render items and options; on option click mark correctness, show explanation; if correct mark item complete; already-completed items render as solved with correct answer/explanation; wrong answer allows retry. Update progress after each correct answer.
- Progress UI: compute `DefenseState.computeReadiness(progress, DefenseData.allItemIds)`, set text/percent and progress fill width; render badge list with unlocked state from `computeBadges`; reset button confirms with localized string, resets `DefenseState`, resets labs (`dispatch({type:'reset'})`), re-renders quizzes/labs/progress.
- Language preference + section restore:
  - On init on a 42 page, save current `lang` via `DefenseState.saveLang(storage, lang)`.
  - On `[data-lang-toggle]` click, save current heading index (index among `.content h1, .content h2`) in `sessionStorage` under `'defense-section-index'` (try/catch; ignore failures) and set `'defense-restore-section' = '1'`.
  - On init, if `'defense-restore-section'` is `'1'`, consume/remove flag and scroll matching heading index into view (try/catch; fall back to top).
- All user-facing text from strings; terminal command lines/logs remain as engine output.

- [ ] **Step 1: Implement `src/42-defense.js`** with an IIFE; initialize on `DOMContentLoaded` (or immediately if document already loaded). Guard missing globals/DOM elements gracefully. Use `document.createElement` / `textContent` to avoid HTML injection and keep strings safe. Add `node --check src/42-defense.js`.
- [ ] **Step 2: Manual smoke verification (deferred to Task 7/8 after pages exist):** listed in Task 7/8.
- [ ] **Step 3: Commit**
  - `git add src/42-defense.js && git commit -m "feat: add 42 Defense interactive DOM app"`

---

### Task 7: Layout, styles, English story page, template verification

**Files:**
- Modify: `layouts/layout.ejs`
- Create: `src/defense.scss`
- Create: `src/42-defense.md`
- Modify: `src/index.md` (small discovery link only)
- Modify: `src/main.scss` only if shared header button CSS needs adjustment (keep minimal)

**Interfaces / Layout requirements:**
- In `layouts/layout.ejs`:
  - Derive `pageLang = (typeof lang !== 'undefined' && lang) ? lang : 'en'`; `isDefense = (typeof pageKind !== 'undefined' && pageKind === 'defense')`.
  - `<html lang="<%= pageLang %>">`.
  - Guard optional frontmatter with `typeof` checks (`alternateUrl`, `alternateLabel`, `pageKind`, `lang`) so existing pages without those keys keep rendering; when defined, render toggle and localized chrome.
  - Chrome labels by language: English existing labels unchanged; Korean for defense pages: site title/subtitle (`Makefile 배우기` / `가장 맛있는 예제와 함께`), intro buttons (`튜토리얼 시작`, `Makefile 쿡북`, `42 디펜스 스토리`), sidebar title (`Makefile 튜토리얼`), language toggle label from frontmatter `alternateLabel`.
  - Buttons hrefs: `/#getting-started`, `/#makefile-cookbook`, `/42-defense.html` with `id="nav-42-link"` (index.js in Task 4 already rewrites it to `/42-defense.ko.html` when `defense-lang === 'ko'`).
  - If `alternateUrl` defined: render `<a class="lang-toggle" data-lang-toggle href="<%= alternateUrl %>"><%= alternateLabel %></a>` in header/intro area.
  - Load `/defense.css` and scripts in order on defense pages:
    `<link rel="stylesheet" href="/defense.css">`, then before `</body>` (or in head with defer) `./defense-engine.js`, `./defense-state.js`, `./defense-data.js`, `./42-defense.js` with `defer` in that order.
  - `<body data-page="<%= isDefense ? 'defense' : 'tutorial' %>" data-lang="<%= pageLang %>">`.
  - Sidebar title link: `/` on defense pages, `#top` otherwise (or equivalent non-breaking).
- `src/42-defense.md` frontmatter:
  ```yaml
  ---
  title: 42 Defense Story
  draft: false
  collection: Get Started
  layout: layout.ejs
  date: 2026-12-18
  autotoc: true
  lang: en
  pageKind: defense
  ---
  ```
  (Do not add `alternateUrl`/`alternateLabel` until Korean page exists in Task 8.)
- English page content must cover the spec: hero with progress UI (`data-defense-readiness`, `data-defense-progress-fill`, `data-defense-badges`, reset button), Reality Check (Norm vs Makefile contract + explicit SRCS as safe convention + subject PDF priority), 4 stages with narrative, accurate explanations, full code blocks, lab placeholders (`data-lab` matching Task 6), quiz placeholders (`data-quiz`), Stage 5 final boss + both final templates (executable + library) + evaluation checklist/commands. Use concrete filenames/patterns from spec. Mention `make` second run output accurately (`Nothing to be done for 'all'` / `'app' is up to date` for `make app`), `-MP` behavior accurately, and `ar rcs` / `ranlib` note.
- `src/defense.scss`: style hero, stage sections, progress panel, badges, lab widget states/files/controls/log/d-file, quiz cards/options feedback, language toggle, responsive layout, focus styles, `prefers-reduced-motion` for any transitions; use existing palette (`#002b36`, `#2aa198`, `#859900`, `#b58900`, `#dc322f`, etc.).
- `src/index.md`: add a short note/link near intro to `/42-defense.html` (English); no content rewrite.

**Verification / tests:**
- [ ] **Step 1: Build with toolchain and verify generated assets**
  - Run: `nvm use 12.22.12 && yarn build`
  - Expected: build completes; `docs/42-defense.html` exists; `docs/defense.css`, `docs/defense-engine.js`, `docs/defense-state.js`, `docs/defense-data.js`, `docs/42-defense.js` exist; `docs/index.html` contains the 42 Defense link; original tutorial links/code intact.
- [ ] **Step 2: Verify actual GNU Make templates** in `/tmp/opencode/mkverify` (create temp project from the exact executable and library template code blocks):
  - Executable: build once, run `make` again (no compile/link), edit/touch header then `make` (main.o + link), `make clean` (`.o`/`.d` gone, binary remains), `make fclean` (binary gone), `make re` (builds), `make bonus` twice (second no link), delete header with `-MP` behavior and without `-MP` expected errors.
  - Library: `make` creates `libft.a`; `ar -t` includes mandatory objects; second `make` no-op; `make bonus` twice (second no-op); archive includes bonus member; `fclean` removes archive/objects/deps. Use `LC_ALL=C` and compare expected command/output patterns.
- [ ] **Step 3: Browser/local smoke check English page**
  - Serve `docs/` locally (e.g. `python3 -m http.server 8000 -d docs`) and open `/42-defense.html` (use browser tool if available, otherwise inspect via curl/DOM checks): verify header/TOC/styles load, all four lab placeholders render controls/logs, actions update state, quizzes respond, progress/badges update, reset works, copy buttons work, no console errors.
  - Run: `node --check src/42-defense.js src/defense-engine.js src/defense-state.js src/defense-data.js src/index.js` (run individually; `node --check` accepts one file).
- [ ] **Step 4: Commit source** (do not commit `docs/` yet; final Task 8 handles build artifact commit)
  - `git add layouts/layout.ejs src/defense.scss src/42-defense.md src/index.md src/main.scss && git commit -m "feat: add English 42 Defense Story page and styles"`

---

### Task 8: Korean page + language toggle + generated docs + final verification

**Files:**
- Create: `src/42-defense.ko.md`
- Modify: `src/42-defense.md` (frontmatter `alternateUrl: /42-defense.ko.html`, `alternateLabel: 한국어`)
- Modify: `src/42-defense.ko.md` frontmatter (`lang: ko`, `pageKind: defense`, `alternateUrl: /42-defense.html`, `alternateLabel: English`)
- Modify: `src/index.md` (add Korean link `/42-defense.ko.html` next to discovery note)
- Regenerate: `docs/**` (no layout change needed in this task; Task 4 `index.js` handles nav preference and Task 6 `42-defense.js` handles toggle preference)

**Interfaces / requirements:**
- Korean page frontmatter:
  ```yaml
  ---
  title: 42 디펜스 스토리
  draft: false
  collection: Get Started
  layout: layout.ejs
  date: 2026-12-18
  autotoc: true
  lang: ko
  pageKind: defense
  alternateUrl: /42-defense.html
  alternateLabel: English
  ---
  ```
- Full Korean translation mirroring every section, code block, placeholder (`data-lab`, `data-quiz`) and checklist; keep code identifiers/commands unchanged.
- English page adds alternateUrl/alternateLabel as above.
- Header nav on index: `src/index.js` (Task 4) reads `defense-lang` from localStorage if available; if `'ko'`, set `#nav-42-link` href to `/42-defense.ko.html`; otherwise `/42-defense.html`. No auto-redirect. On defense pages, `42-defense.js` saves current lang to `defense-lang`.
- Language toggle click saves section index and navigates; target page attempts to scroll to corresponding heading index and clears the flag; direct URL stays same language.

**Verification / tests:**
- [ ] **Step 1: Build and verify both pages**
  - Run: `nvm use 12.22.12 && yarn build`
  - Expected: `docs/42-defense.html`, `docs/42-defense.ko.html`, all assets generated; both pages have correct `<html lang>`, localized chrome/nav, toggle hrefs, placeholders count matching (4 labs, 5 quizzes each).
- [ ] **Step 2: Run all Node tests + syntax checks**
  - Run: `node tests/defense-engine.test.js && node tests/defense-state.test.js && node tests/defense-data.test.js`
  - Run `node --check` on `src/defense-engine.js`, `src/defense-state.js`, `src/defense-data.js`, `src/42-defense.js`, `src/index.js`; all pass.
- [ ] **Step 3: Browser smoke check both languages**
  - Serve `docs/`; verify English default from `/`, Korean page from direct URL and toggle; stored preference changes index 42 link; progress persists across reload and language switch; reset clears; each lab action works; each quiz marks correct/incorrect and final badges/readiness update; copy buttons on both pages; header buttons anchor correctly from 42 pages; no console errors; check mobile width layout.
- [ ] **Step 4: Check real Make templates one final time** (exact content from final pages) and `git diff --check`.
- [ ] **Step 5: Commit source + generated docs**
  - `git add src/42-defense.ko.md src/42-defense.md src/index.md layouts/layout.ejs docs && git commit -m "feat: add Korean 42 Defense Story and build docs"`

---

## Self-Review Notes (for implementer)

- Engine logs are terminal output (English/standard make text) regardless of page language; all UI chrome/labels/quiz content must be localized via `DefenseData.strings`.
- Keep `docs/` changes out of intermediate commits; regenerate and commit in Task 8 only, after all JS/CSS/pages exist.
- The English/Korean pages must contain exactly four `data-lab` placeholders (`relink`, `header`, `bonus`, `archive`) and five `data-quiz` placeholders (`stage-1`…`stage-4`, `final-boss`).
