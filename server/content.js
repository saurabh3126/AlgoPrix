import { course } from './learning.js';
import { problems, practiceSections } from './practice.js';
import { ServiceError } from './judge0.js';
import { programmeCohorts } from './programme-cohorts.js';
export const readCourse = async store => (await store?.platform?.content.findOne({ _id: 'course' }))?.value || course;
export const readCohort = async (store, id) => { if (!Object.hasOwn(programmeCohorts, id)) return null; const base = programmeCohorts[id]; const override = await store?.platform?.courseOverrides.findOne({ _id: id }); return override ? { ...base, name: override.name || base.name, description: override.description || base.description, eligibility: override.eligibility || base.eligibility, active: override.active !== false } : { ...base, active: true }; };
export const readProblems = async store => {
  const saved = (await store?.platform?.content.findOne({ _id: 'problems' }))?.value;
  if (!saved) return problems;
  // New shipped problems appear even if an older admin catalogue override exists.
  // Existing edited records win by stable ID, preserving bookmarks and authored changes.
  const merged = new Map(problems.map(problem => [problem.id, problem]));
  for (const problem of saved) { const base = merged.get(problem.id); merged.set(problem.id, { ...base, ...problem, section: problem.section || base?.section || 'dsa', stage: problem.stage || base?.stage || 'Intermediate', topic: problem.topic === 'Graphs' ? 'Graph traversal' : problem.topic }); }
  return [...merged.values()];
};
function check(condition) { if (!condition) throw new ServiceError(400, 'Invalid content. Check required fields, unique IDs, limits, and existing IDs.'); }
const string = (value, max = 10000) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const strings = (value, max = 30) => Array.isArray(value) && value.length > 0 && value.length <= max && value.every(item => string(item));
export async function saveContent(store, kind, value) {
  check(['course', 'problems'].includes(kind));
  const current = kind === 'course' ? (await readCourse(store)).lessons : await readProblems(store);
  const items = kind === 'course' ? value?.lessons : value;
  check(Array.isArray(items) && items.length > 0 && items.length <= (kind === 'course' ? 200 : 1000));
  const ids = items.map(item => item?.id); check(ids.every(id => typeof id === 'string' && /^[a-z][a-z0-9-]{0,79}$/.test(id)) && new Set(ids).size === ids.length && current.every(item => ids.includes(item.id)));
  let sanitized;
  if (kind === 'course') {
    check(value.id === course.id && string(value.title, 120) && string(value.description, 1000));
    sanitized = { id: value.id, title: value.title, description: value.description, lessons: items.map(item => { check(string(item.title, 120) && string(item.topic, 80) && Number.isInteger(item.minutes) && item.minutes >= 1 && item.minutes <= 180 && strings(item.paragraphs) && string(item.example, 20000) && string(item.question, 1000) && strings(item.options, 8) && item.options.length >= 2 && Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.options.length && string(item.explanation, 3000)); return { id: item.id, title: item.title, topic: item.topic, minutes: item.minutes, paragraphs: item.paragraphs, example: item.example, question: item.question, options: item.options, answer: item.answer, explanation: item.explanation }; }) };
  } else {
    const lessons = (await readCourse(store)).lessons;
    sanitized = items.map(item => { const section = item.section || 'dsa', stage = item.stage || 'Intermediate'; check(practiceSections.some(value => value.id === section) && ['Beginner', 'Intermediate', 'Advanced'].includes(stage) && string(item.title, 120) && ['Easy', 'Medium', 'Hard'].includes(item.difficulty) && string(item.topic, 80) && string(item.statement) && strings(item.constraints) && Array.isArray(item.examples) && item.examples.length > 0 && item.examples.length <= 10 && item.examples.every(example => string(example.input) && string(example.output) && string(example.why)) && string(item.hint) && string(item.approach) && string(item.complexity, 1000) && (item.lesson === null || lessons.some(lesson => lesson.id === item.lesson))); return { id: item.id, section, stage, title: item.title, difficulty: item.difficulty, topic: item.topic, statement: item.statement, constraints: item.constraints, examples: item.examples.map(example => ({ input: example.input, output: example.output, why: example.why })), hint: item.hint, approach: item.approach, complexity: item.complexity, lesson: item.lesson }; });
  }
  await store.platform.content.updateOne({ _id: kind }, { $set: { value: sanitized, updatedAt: new Date() } }, { upsert: true });
  return { ok: true };
}
