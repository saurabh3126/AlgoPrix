import { randomUUID, randomBytes } from 'node:crypto';
import { hashPassword } from './accounts.js';
import { ServiceError } from './judge0.js';
import { readCohort } from './content.js';
import { programmeCohorts } from './programme-cohorts.js';
const fail = (code, message) => { throw new ServiceError(code, message); };
const text = (v, max=100) => { if(typeof v!=='string'||!v.trim()||v.length>max) fail(400,'Required field is missing or too long.');return v.trim(); };
export async function academicRequest({c,store,authorization,user,path,method,input}) {
 const role=authorization.roleFor(user), admin=role==='admin', tpo=role==='tpo', teacher=role==='teacher';
 const profile=admin?null:await (tpo?c.tpoProfiles:teacher?c.teacherProfiles:c.studentProfiles).findOne({_id:user.id});
 if(!admin&&(!profile||!await c.colleges.findOne({_id:profile.collegeId,active:{$ne:false}}))) fail(403,'An active college assignment is required.');
 const scope=admin?{}:{collegeId:profile.collegeId,...(teacher?{_id:{$in:profile.sectionIds||[]}}:tpo?{}:{_id:profile.sectionId||''})};
 const sections=await c.sections.find(scope).sort({department:1,batch:1,name:1}).toArray();
 const audit=async(action,target)=>c.auditLogs.insertOne({_id:randomUUID(),userId:user.id,action,target,createdAt:new Date()});
 if(path==='/academics'&&method==='GET') return {role,sections,colleges:await c.colleges.find(admin?{}:{_id:profile.collegeId},{projection:{name:1,code:1}}).toArray(),courses:Object.keys(programmeCohorts)};
 if(path==='/academics/sections'&&method==='POST') {
  if(!admin)fail(403,'Only Admin can create sections.');
  const collegeId=text(input.collegeId),department=text(input.department),name=text(input.name,30),batch=Number(input.batch);
  if(!Number.isInteger(batch)||batch<2020||batch>2100)fail(400,'Enter a graduation batch between 2020 and 2100.');
  if(!await c.colleges.findOne({_id:collegeId,active:{$ne:false}}))fail(400,'Choose an active college.');
  const section={_id:randomUUID(),collegeId,department,name,batch,cohortIds:[],createdAt:new Date()};
  try{await c.sections.insertOne(section);}catch(e){if(e.code===11000)fail(409,'Section already exists.');throw e;}await audit('section.created',section._id);return {section};
 }
 if(path==='/academics/teachers'&&method==='POST') {
  if(!tpo&&!admin)fail(403,'Only TPO or Admin can create teachers.');
  if(!Array.isArray(input.sectionIds)||!input.sectionIds.length||input.sectionIds.length>100)fail(400,'Assign at least one section.');
  const assigned=input.sectionIds.map(id=>sections.find(s=>s._id===id));if(assigned.some(s=>!s)||new Set(assigned.map(s=>s.collegeId)).size!==1)fail(403,'Sections must belong to one authorized college.');
  const name=text(input.name,80),email=text(input.email,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Enter a valid email.');
  const password='Ax!'+randomBytes(16).toString('base64url'),id=randomUUID(),collegeId=assigned[0].collegeId;
  try{await c.users.insertOne({_id:id,name,email,role:'teacher',collegeId,passwordHash:await hashPassword(password),mustChangePassword:true,createdAt:new Date()});}catch(e){if(e.code===11000)fail(409,'Email already exists.');throw e;}
  try{await c.teacherProfiles.insertOne({_id:id,collegeId,sectionIds:[...new Set(input.sectionIds)]});}catch(e){await c.users.deleteOne({_id:id});throw e;}await audit('teacher.created',id);return {email,temporaryPassword:password};
 }
 const match=/^\/academics\/sections\/([^/]+)(?:\/(cohorts|coverage|students))?$/.exec(path);
 if(!match)fail(404,'Not found.');const section=sections.find(s=>s._id===match[1]);if(!section)fail(403,'Section access denied.');
 if(match[2]==='cohorts'&&method==='PUT') {if(!admin)fail(403,'Only Admin verifies section cohorts.');if(!Array.isArray(input.cohortIds)||input.cohortIds.some(id=>!Object.hasOwn(programmeCohorts,id)))fail(400,'Choose valid cohorts.');await c.sections.updateOne({_id:section._id},{$set:{cohortIds:[...new Set(input.cohortIds)],verifiedBy:user.id,verifiedAt:new Date()}});await audit('section.cohorts_verified',section._id);return {ok:true};}
 const cohorts=await Promise.all((section.cohortIds||[]).map(id=>readCohort(store,id)));
 if(!match[2]&&method==='GET')return {section,cohorts:cohorts.filter(Boolean),coverage:await c.classCoverage.find({sectionId:section._id}).sort({date:-1}).limit(500).toArray()};
 if(match[2]==='coverage'&&method==='POST') {
  if(!admin&&!teacher)fail(403,'Only an assigned teacher or Admin may record classes.');
  const cohort=cohorts.find(v=>v?.id===input.courseId),topic=text(input.topic,200),date=text(input.date,10);
  const validTopics=cohort?.modules.flatMap(m=>[m.title,...(m.sections||[]).map(s=>s.title)])||[];
  if(!validTopics.includes(topic))fail(400,'Select a topic from a verified cohort.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)fail(400,'Enter a valid class date.');
  const notes=typeof input.notes==='string'?input.notes.trim():'';if(notes.length>3000)fail(400,'Notes are too long.');
  const row={_id:randomUUID(),sectionId:section._id,collegeId:section.collegeId,courseId:cohort.id,topic,date,notes,teacherId:user.id,teacherName:user.name,createdAt:new Date()};
  try{await c.classCoverage.insertOne(row);}catch(e){if(e.code===11000)fail(409,'This topic already has a class log for that date.');throw e;}await audit('class.recorded',row._id);return {ok:true};
 }
 if(match[2]==='students'&&method==='GET') {if(!admin&&!tpo&&!teacher)fail(403,'Staff access required.');return {students:await c.studentProfiles.find({sectionId:section._id}).toArray()};}
 if(match[2]==='students'&&method==='POST') {
  if(!admin)fail(403,'Only Admin creates student accounts.');const name=text(input.name,80),registrationNumber=text(input.registrationNumber,50).toUpperCase(),email=text(input.email,254).toLowerCase();
  if(!/^[A-Z0-9._/-]+$/.test(registrationNumber)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Enter a valid registration number and email.');
  if(await c.users.findOne({registrationNumber}))fail(409,'Registration number already exists; registration-only login requires a unique number.');
  const id=randomUUID(),password='Ax!'+randomBytes(16).toString('base64url');
  try{await c.users.insertOne({_id:id,name,email,registrationNumber,role:'student',collegeId:section.collegeId,passwordHash:await hashPassword(password),mustChangePassword:true,createdAt:new Date()});}catch(e){if(e.code===11000)fail(409,'Account already exists.');throw e;}
  try{await c.studentProfiles.insertOne({_id:id,collegeId:section.collegeId,sectionId:section._id,enrollmentNumber:registrationNumber,branch:section.department,section:section.name,graduationYear:section.batch});}catch(e){await c.users.deleteOne({_id:id});throw e;}await audit('student.created',id);return {registrationNumber,email,temporaryPassword:password,emailSent:false};
 }
 fail(404,'Not found.');
}
