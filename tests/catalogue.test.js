import { test } from 'node:test';
import assert from 'node:assert/strict';
import { problems, practiceSections } from '../server/practice.js';
import { dsaTopics } from '../server/dsa-catalog.js';
import { readProblems, saveContent } from '../server/content.js';
import { createApp } from '../server/app.js';

test('DSA catalogue has complete, unique briefs and broad staged topic coverage', () => {
  assert.equal(problems.length, 288);
  assert.equal(dsaTopics.length, 41);
  assert.equal(new Set(problems.map(problem => problem.id)).size, problems.length);
  assert.equal(new Set(problems.map(problem => problem.title)).size, problems.length);
  for (const topic of dsaTopics) assert.ok(problems.filter(problem => problem.topic === topic.name).length >= 5, topic.name);
  for (const problem of problems) {
    assert.equal(problem.section, 'dsa');
    assert.ok(dsaTopics.some(topic => topic.name === problem.topic));
    assert.ok(['Beginner', 'Intermediate', 'Advanced'].includes(problem.stage));
    assert.ok(['Easy', 'Medium', 'Hard'].includes(problem.difficulty));
    assert.match(problem.id, /^[a-z][a-z0-9-]{0,79}$/);
    for (const key of ['title','statement','hint','approach','complexity']) assert.ok(typeof problem[key] === 'string' && problem[key].trim(), `${problem.id}: ${key}`);
    assert.ok(problem.constraints.length && problem.constraints.every(value => typeof value === 'string' && value.length));
    assert.ok(problem.examples.length);
    for (const example of problem.examples) for (const key of ['input','output','why']) assert.ok(typeof example[key] === 'string' && example[key].length, `${problem.id}: ${key}`);
  }
  for (const id of ['pair-target','range-sums','lower-bound','best-window','shortest-hops','balanced-brackets']) assert.ok(problems.some(problem => problem.id === id));
});

test('older admin catalogue edits survive expansion and new fields survive publishing', async () => {
  let stored = [{ ...problems[0], title: 'Administrator edited title' }];
  delete stored[0].section; delete stored[0].stage;
  const content = { findOne: async query => query._id === 'problems' ? { value: stored } : null, updateOne: async (query, update) => { stored = update.$set.value; } };
  const store = { platform: { content } };
  const merged = await readProblems(store);
  assert.equal(merged.length, problems.length);
  assert.equal(merged.find(problem => problem.id === problems[0].id).title, 'Administrator edited title');
  assert.ok(merged.every(problem => problem.section === 'dsa'));
  await saveContent(store, 'problems', merged);
  assert.ok(stored.every(problem => ['Beginner','Intermediate','Advanced'].includes(problem.stage)));
  await assert.rejects(saveContent(store, 'problems', merged.map((problem, index) => index ? problem : { ...problem, section: 'unregistered' })), error => error.status === 400);
  await assert.rejects(saveContent(store, 'problems', merged.slice(1)), error => error.status === 400);
});

test('practice sections, DSA routes and section filtering work without authentication', async t => {
  const server = createApp({ env: {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const sections = await (await fetch(origin + '/api/practice/sections')).json();
  assert.equal(sections.sections.length, practiceSections.length);
  assert.equal(sections.sections[0].problemCount, problems.length);
  assert.equal(sections.sections[0].topicCount, dsaTopics.length);
  const catalogue = await (await fetch(origin + '/api/practice/problems?section=dsa')).json();
  assert.equal(catalogue.problems.length, problems.length);
  assert.equal((await fetch(origin + '/api/practice/problems?section=unknown')).status, 404);
  const landing = await (await fetch(origin + '/practice')).text();
  assert.match(landing, /practice-sections.js/);
  const dsa = await (await fetch(origin + '/practice/dsa')).text();
  assert.match(dsa, /dsa-practice.js/);
  for (const path of ['/practice/dsa/','/practice-sections.js','/dsa-practice.js']) assert.equal((await fetch(origin + path)).status, 200);
});
