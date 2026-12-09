import { connectDatabase } from '../server/database.js';
import { hashPassword } from '../server/accounts.js';

const db = await connectDatabase(process.env);
if (!db) throw new Error('MONGO_URI is required to seed demo users.');

const now = new Date();
const collegeId = 'demo-college-algonix';
const studentId = 'demo-student-algonix';
const teacherId = 'demo-teacher-algonix';
const studentPassword = 'DemoStudent!2026';
const teacherPassword = 'DemoTeacher!2026';

await db.platform.colleges.updateOne(
  { _id: collegeId },
  { $set: { name: 'AlgoPrix Demo College', code: 'MOCKUNI', city: 'Demo City', state: 'Demo State', active: true, updatedAt: now }, $setOnInsert: { createdAt: now, createdBy: 'demo-seed' } },
  { upsert: true }
);

await db.platform.users.updateOne(
  { _id: studentId },
  { $set: { name: 'Demo Student', email: 'demo.student@mockuni.example', loginKey: 'MOCKUNI:DEMO-2027-001', collegeId, registrationNumber: 'DEMO-2027-001', role: 'student', mustChangePassword: false, emailVerified: true, disabled: false, updatedAt: now }, $setOnInsert: { passwordHash: await hashPassword(studentPassword), createdAt: now, createdBy: 'demo-seed' } },
  { upsert: true }
);
await db.platform.studentProfiles.updateOne(
  { _id: studentId },
  { $set: { collegeId, enrollmentNumber: 'DEMO-2027-001', branch: 'Computer Science', section: 'A', graduationYear: 2027, academicYear: 2, updatedAt: now }, $setOnInsert: { createdAt: now, createdBy: 'demo-seed' } },
  { upsert: true }
);

await db.platform.users.updateOne(
  { _id: teacherId },
  { $set: { name: 'Demo Teacher', email: 'demo.teacher@mockuni.example', collegeId, role: 'teacher', mustChangePassword: false, emailVerified: true, disabled: false, updatedAt: now }, $setOnInsert: { passwordHash: await hashPassword(teacherPassword), createdAt: now, createdBy: 'demo-seed' } },
  { upsert: true }
);
await db.platform.profiles.updateOne(
  { _id: teacherId },
  { $set: { collegeId, designation: 'DSA Faculty', assignedSections: [{ graduationYear: 2027, branch: 'Computer Science', section: 'A' }], updatedAt: now }, $setOnInsert: { createdAt: now, createdBy: 'demo-seed' } },
  { upsert: true }
);

console.log(JSON.stringify({ college: { code: 'MOCKUNI', name: 'AlgoPrix Demo College' }, student: { login: 'MOCKUNI + DEMO-2027-001', password: studentPassword }, teacher: { email: 'demo.teacher@mockuni.example', password: teacherPassword } }, null, 2));
await db.close();
