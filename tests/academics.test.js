import test from 'node:test';
import assert from 'node:assert/strict';
import { academicRequest } from '../server/academics.js';
import { createAuthorization } from '../server/authorization.js';
test('teacher queries only assigned sections and cannot access another section',async()=>{
 const c={teacherProfiles:{findOne:async()=>({collegeId:'college-a',sectionIds:['section-a']})},colleges:{findOne:async()=>({_id:'college-a'})},sections:{find(query){assert.deepEqual(query,{collegeId:'college-a',_id:{$in:['section-a']}});return {sort:()=>({toArray:async()=>[{_id:'section-a',collegeId:'college-a'}]})};}}};
 await assert.rejects(academicRequest({c,store:{},authorization:createAuthorization(),user:{id:'teacher',role:'teacher'},path:'/academics/sections/section-b',method:'GET'}),/Section access denied/);
 await assert.rejects(academicRequest({c,store:{},authorization:createAuthorization(),user:{id:'teacher',role:'teacher'},path:'/academics/sections/section-a/cohorts',method:'PUT',input:{cohortIds:[]}}),/Only Admin/);
});
test('teacher without a college assignment is denied',async()=>{
 await assert.rejects(academicRequest({c:{teacherProfiles:{findOne:async()=>null}},authorization:createAuthorization(),user:{id:'teacher',role:'teacher'},path:'/academics',method:'GET'}),/active college assignment/);
});
