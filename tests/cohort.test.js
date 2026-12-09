import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basicCohort, basicQuestions } from '../server/basic-cohort.js';
import { problems } from '../server/practice.js';
import { createApp } from '../server/app.js';
test('Basic DSA has 148 unique ordered assignments across 6 units', () => {
  const ids = basicCohort.modules.flatMap(module => module.problemIds);
  assert.equal(basicCohort.modules.length, 6);
  assert.equal(ids.length, 148);
  assert.equal(basicCohort.modules.flatMap(unit => unit.sections).length, 24);
  for (const unit of basicCohort.modules) assert.deepEqual(unit.problemIds, unit.sections.flatMap(section => section.problemIds));
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) { const question = problems.find(p => p.id === id); assert.ok(question, id); assert.notEqual(question.difficulty, 'Hard'); }
  for (const question of basicQuestions) assert.ok(ids.includes(question.id));
});
test('Public cohort preserves IDs, order and administrator edits', async t => {
  const server = createApp({ env: {}, content: { problems: async () => problems.map(p => p.id === 'basic-even-odd' ? { ...p, title: 'Updated question' } : p) } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(origin + '/api/practice/cohorts/basic-dsa');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.deepEqual(data.problems.map(p => p.id), basicCohort.modules.flatMap(m => m.problemIds));
  assert.equal(data.problems[0].title, 'Updated question');
  assert.equal(data.topics.length, 6);
  data.problems.forEach((p, index) => { assert.equal(p.cohortOrder, index); assert.equal(p.guided, p.difficulty !== 'Easy'); assert.ok(p.originalTopic); });
  assert.equal((await fetch(origin + '/cohorts/basic-dsa')).status, 200);
});

test('Basic programme includes ordered units, valid assignments and soft-skills assessments', () => {
 basicCohort.modules.forEach((unit, i) => {
  assert.ok(unit.title.startsWith(`Unit ${i+1} · `));
  assert.equal(unit.assignmentIds.length, unit.sections.length * 2);
  for (const id of unit.assignmentIds) assert.ok(unit.problemIds.includes(id));
  assert.ok(unit.assessment && unit.outcome);
 });
 assert.equal(basicCohort.softSkills.length, 4);
 const activities = basicCohort.softSkills.flatMap(u => u.activities);
 assert.equal(activities.length, 24);
 assert.equal(new Set(activities.map(a => a.id)).size, 24);
 assert.equal(activities.filter(a => a.type === 'Assessment').length, 4);
 assert.ok(activities.every(a => a.prompt && a.review));
});
