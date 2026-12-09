import {test} from 'node:test';
import assert from 'node:assert/strict';
import {programmeCohorts} from '../server/programme-cohorts.js';
import {problems} from '../server/practice.js';
import {createApp} from '../server/app.js';
test('All programmes have six populated units and valid unique question assignments',()=>{
 for(const cohort of Object.values(programmeCohorts)){
  assert.equal(cohort.modules.length,6);
  const ids=cohort.modules.flatMap(u=>u.problemIds);assert.equal(new Set(ids).size,ids.length);
  for(const unit of cohort.modules){assert.ok(unit.problemIds.length);for(const id of unit.problemIds)assert.ok(problems.some(p=>p.id===id),id);for(const id of unit.assignmentIds)assert.ok(unit.problemIds.includes(id));}
  assert.ok(cohort.softSkills.every(u=>u.activities.every(a=>a.prompt&&a.review)));
 }
 assert.equal(programmeCohorts.advanced.systemDesign.length,6);
 assert.equal(programmeCohorts.expert.systemDesign.length,6);
});
test('Each card curriculum is public and unknown programme IDs return 404',async t=>{
 const server=createApp({env:{}});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{server.close(r);server.closeAllConnections();}));
 const base=`http://127.0.0.1:${server.address().port}`;
 for(const [id,cohort] of Object.entries(programmeCohorts)){const response=await fetch(base+'/api/practice/cohorts/'+id);assert.equal(response.status,200);const data=await response.json();assert.deepEqual(data.problems.map(p=>p.id),cohort.modules.flatMap(u=>u.problemIds));}
 for(const id of ['unknown','toString','__proto__'])assert.equal((await fetch(base+'/api/practice/cohorts/'+id)).status,404);
});
test('Intermediate covers all reference training areas with substantive activities',()=>{
 const c=programmeCohorts.intermediate;
 assert.deepEqual(c.trainingAreas.map(a=>a.title),['Intermediate Problem Solving','Pattern Recognition & Application','Independent Coding Practice','Optimisation Techniques','Introduction to Competitive Programming']);
 assert.equal(c.trainingAreas.flatMap(a=>a.activities).length,15);
 assert.equal(c.softSkills.flatMap(u=>u.activities).length,12);
 const activities=[...c.trainingAreas.flatMap(a=>a.activities),...c.softSkills.flatMap(u=>u.activities)];
 assert.equal(new Set(activities.map(a=>a.id)).size,27);
 assert.ok(activities.every(a=>a.prompt.length>40&&a.review.length>30));
 assert.equal(c.modules.flatMap(u=>u.problemIds).length,101);
});
test('Advanced covers reference tracks with activities and design review guidance',()=>{
 const c=programmeCohorts.advanced;
 assert.deepEqual(c.trainingAreas.map(a=>a.title),['Advanced Problem Solving','Competitive Programming Training','Complex Coding Challenges','Timed Coding Contests','Advanced Techniques & Optimisation']);
 assert.deepEqual(c.designAreas.map(a=>a.title),['High-Level Design (HLD)','System Architecture Fundamentals','Common System Design Problems']);
 assert.equal(c.trainingAreas.flatMap(a=>a.activities).length,15);
 assert.equal(c.softSkills.flatMap(a=>a.activities).length,12);
 assert.equal(c.designAreas.flatMap(a=>a.activities).length,12);
 const activities=[...c.trainingAreas,...c.softSkills,...c.designAreas].flatMap(a=>a.activities);
 assert.equal(new Set(activities.map(a=>a.id)).size,39);
 assert.ok(activities.every(a=>a.prompt.length>40&&a.review.length>30));
 assert.equal(c.modules.flatMap(u=>u.problemIds).length,50);
});
test('Expert covers every reference area with substantive exercises',()=>{
 const c=programmeCohorts.expert;
 assert.deepEqual(c.trainingAreas.map(a=>a.title),['Contest-Focused Training','Complex Problem-Solving Techniques','Advanced Tricks & Tactics','High-Difficulty Coding Contests','Contest Strategy & Performance Analysis']);
 assert.deepEqual(c.designAreas.map(a=>a.title),['Low-Level Design (LLD)','Object-Oriented Design','Design Patterns','Class & Component Design','Practical Design Problems']);
 assert.deepEqual(c.softSkills.map(a=>a.title.split(' · ')[1]),['Advanced Technical Communication','Explaining Complex Solutions','Technical Discussions & Presentations']);
 assert.equal(c.trainingAreas.flatMap(a=>a.activities).length,15);
 assert.equal(c.designAreas.flatMap(a=>a.activities).length,18);
 assert.equal(c.softSkills.flatMap(a=>a.activities).length,12);
 const tasks=[...c.trainingAreas,...c.designAreas,...c.softSkills].flatMap(a=>a.activities);
 assert.equal(new Set(tasks.map(a=>a.id)).size,45);
 assert.ok(tasks.every(a=>a.prompt.length>40&&a.review.length>30));
 assert.equal(c.modules.flatMap(u=>u.problemIds).length,45);
});
