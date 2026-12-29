import test from 'node:test';
import assert from 'node:assert/strict';
import subjects from '../data/vtuSubjects.json' with { type: 'json' };

test('VTU course codes identify a semester and have a usable title', () => {
  for (const [code, title] of Object.entries(subjects)) {
    assert.match(code, /^(?:1?B[A-Z]+[1-8]\d{2}[A-Z]?|(?:22|3)?MBA[A-Z]*[1-4]\d{1,2})$/);
    assert.ok(title.trim() && !title.includes('BOS will publish'), code);
  }
});

test('scheme-specific codes stay distinct and unrelated programmes are excluded', () => {
  assert.equal(subjects.BAD601, 'Big Data Analytics');
  assert.equal(subjects['1BAD601'], 'Natural Language Processing');
  assert.equal(subjects['3MBA105'], 'Marketing Management');
  assert.equal(subjects.BAU301, undefined);
});
