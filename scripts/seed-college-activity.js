import {connectDatabase} from '../server/database.js';
import {hashPassword} from '../server/accounts.js';
const db=await connectDatabase(process.env);
try {
 const c=db.platform, collegeId='demo-college-algonix';
 if(!await c.colleges.findOne({_id:collegeId}))throw new Error('Demo college missing');
 const names=['Aarav Shah','Diya Patel','Kabir Rao','Meera Singh','Rohan Das','Ananya Roy'];
 for(let i=0;i<names.length;i++){
  const id=`demo-college-student-${i+1}`, registrationNumber=`DEMO27${101+i}`;
  await c.users.updateOne({_id:id},{$setOnInsert:{name:names[i],email:`student${i+1}@mockuni.example`,role:'student',collegeId,registrationNumber,loginKey:`MOCKUNI:${registrationNumber}`,passwordHash:await hashPassword('DemoStudent!2026'),disabled:false,demo:true,createdAt:new Date()}},{upsert:true});
  await c.studentProfiles.updateOne({_id:id},{$setOnInsert:{collegeId,enrollmentNumber:registrationNumber,branch:'Computer Science',section:i<3?'A':'B',graduationYear:2027,demo:true}},{upsert:true});
  for(let j=0;j<8+i*5;j++){
   const createdAt=new Date();createdAt.setUTCDate(createdAt.getUTCDate()-27+(j%28));
   await c.activity.updateOne({_id:`${id}:demo-solve:${j}`},{$setOnInsert:{userId:id,kind:'demo-solve',demo:true,problemId:`demo-question-${j+1}`,topic:['Arrays','Strings','Hash tables','Trees','Graphs'][j%5],label:'Simulated solved question',coins:0,read:true,createdAt}},{upsert:true});
  }
 }
 console.log('Seeded 6 demo students and 123 simulated solves.');
}finally{await db.close();}
