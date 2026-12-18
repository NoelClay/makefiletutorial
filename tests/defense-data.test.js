const assert = require('assert');
const Data = require('../src/defense-data.js');

function assertSameKeys(en, ko, path) {
  const enKeys = Object.keys(en).sort();
  const koKeys = Object.keys(ko).sort();
  assert.deepStrictEqual(koKeys, enKeys, 'locale keys differ at ' + path);
  enKeys.forEach((key) => {
    const enVal = en[key];
    const koVal = ko[key];
    if (enVal && typeof enVal === 'object' && !Array.isArray(enVal)) {
      assert.ok(koVal && typeof koVal === 'object' && !Array.isArray(koVal),
        'expected object at ' + path + '.' + key);
      assertSameKeys(enVal, koVal, path + '.' + key);
    } else if (typeof enVal === 'string') {
      assert.strictEqual(typeof koVal, 'string', 'expected string at ' + path + '.' + key);
      assert.ok(enVal.trim().length > 0, 'empty en string at ' + path + '.' + key);
      assert.ok(koVal.trim().length > 0, 'empty ko string at ' + path + '.' + key);
    }
  });
}

assert.strictEqual(Data.stages.length, 5);
assert.deepStrictEqual(Data.stages.map(s => s.id), [
  'stage-1', 'stage-2', 'stage-3', 'stage-4', 'stage-5'
]);

const quizIds = Object.keys(Data.quizzes);
assert.deepStrictEqual(quizIds.sort(), [
  'final-boss', 'stage-1', 'stage-2', 'stage-3', 'stage-4'
]);
['stage-1', 'stage-2', 'stage-3', 'stage-4'].forEach((id) => {
  assert.strictEqual(Data.quizzes[id].items.length, 3, id + ' should have 3 questions');
});
assert.strictEqual(Data.quizzes['final-boss'].items.length, 8);

const seenQuestionIds = {};
quizIds.forEach((quizId) => {
  const items = Data.quizzes[quizId].items;
  assert.ok(Array.isArray(items) && items.length > 0, 'quiz has items: ' + quizId);
  items.forEach((item) => {
    assert.strictEqual(typeof item.id, 'string');
    assert.ok(item.id.length > 0);
    assert.strictEqual(seenQuestionIds[item.id], undefined, 'duplicate question id ' + item.id);
    seenQuestionIds[item.id] = true;
    assert.strictEqual(typeof item.answer, 'number');
    assert.ok(Number.isInteger(item.answer));
    ['en', 'ko'].forEach((locale) => {
      const loc = item[locale];
      assert.ok(loc && typeof loc === 'object', item.id + ' missing ' + locale);
      assert.strictEqual(typeof loc.prompt, 'string');
      assert.ok(loc.prompt.trim().length > 0);
      assert.strictEqual(typeof loc.explain, 'string');
      assert.ok(loc.explain.trim().length > 0);
      assert.ok(Array.isArray(loc.options));
      assert.ok(loc.options.length >= 2);
      assert.strictEqual(loc.options.length, item.en.options.length,
        item.id + ' en/ko option count differs');
      loc.options.forEach((opt) => {
        assert.strictEqual(typeof opt, 'string');
        assert.ok(opt.trim().length > 0);
      });
      assert.ok(item.answer >= 0 && item.answer < loc.options.length,
        item.id + ' answer out of range for ' + locale);
    });
  });
});

assertSameKeys(Data.strings.en, Data.strings.ko, 'strings');
['actions', 'labs', 'settings', 'metrics', 'status', 'files', 'quiz', 'progress', 'badges', 'reset']
  .forEach((section) => {
    assert.ok(Data.strings.en[section], 'missing strings section ' + section);
  });

const allFromStages = [];
Data.stages.forEach((stage) => {
  assert.ok(Array.isArray(stage.items) && stage.items.length > 0);
  stage.items.forEach((itemId) => {
    assert.ok(allFromStages.indexOf(itemId) === -1, 'duplicate stage item ' + itemId);
    allFromStages.push(itemId);
  });
});
assert.deepStrictEqual(Data.allItemIds.slice().sort(), allFromStages.slice().sort());
assert.strictEqual(new Set(Data.allItemIds).size, Data.allItemIds.length);

Data.allItemIds.forEach((itemId) => {
  if (itemId.indexOf('lab-') === 0) {
    assert.ok(['lab-relink', 'lab-header', 'lab-bonus', 'lab-archive'].indexOf(itemId) !== -1,
      'unexpected lab item ' + itemId);
  } else {
    assert.ok(seenQuestionIds[itemId], 'stage references unknown question ' + itemId);
  }
});
Object.keys(seenQuestionIds).forEach((questionId) => {
  assert.ok(Data.allItemIds.indexOf(questionId) !== -1,
    'question not in any stage: ' + questionId);
});

assert.strictEqual(Data.badges.length, 5);
const badgeIds = Data.badges.map(b => b.id);
['relink-slayer', 'header-hunter', 'bonus-breaker', 'archive-keeper', '42-survivor']
  .forEach((id) => assert.ok(badgeIds.indexOf(id) !== -1, 'missing badge ' + id));
Data.badges.forEach((badge) => {
  assert.ok(badge.items.length > 0, badge.id + ' has no items');
  badge.items.forEach((itemId) => {
    assert.ok(Data.allItemIds.indexOf(itemId) !== -1,
      badge.id + ' references unknown item ' + itemId);
  });
});
const survivor = Data.badges.filter(b => b.id === '42-survivor')[0];
assert.deepStrictEqual(survivor.items.slice().sort(), Data.allItemIds.slice().sort());

['relink-slayer', 'header-hunter', 'bonus-breaker', 'archive-keeper']
  .forEach((badgeId, index) => {
    const badge = Data.badges.filter(b => b.id === badgeId)[0];
    assert.deepStrictEqual(badge.items, Data.stages[index].items);
  });

console.log('defense-data tests passed');
