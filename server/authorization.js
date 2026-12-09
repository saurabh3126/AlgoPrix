export const ASSIGNABLE_ROLES = Object.freeze(['student', 'teacher', 'tpo', 'admin']);

const grants = Object.freeze({
  student: [],
  teacher: ['sections.college.view', 'cohorts.college.view', 'classCoverage.college.manage', 'analytics.section.view'],
  tpo: ['students.college.view', 'students.college.manage', 'cohorts.college.assign', 'analytics.college.view', 'announcements.college.manage', 'events.college.manage'],
  admin: ['users.manage', 'roles.assign', 'colleges.manage', 'content.manage', 'cohorts.manage', 'events.manage', 'moderation.manage', 'analytics.manage', 'compiler.manage', 'system.manage', 'audit.view']
});

export function normalizeRole(role) {
  if (role === 'learner') return 'student';
  return ASSIGNABLE_ROLES.includes(role) ? role : 'student';
}

export function createAuthorization(env = {}) {
  const owners = new Set(String(env.ADMIN_USER_IDS || '').split(',').map(value => value.trim()).filter(Boolean));
  const idOf = user => user?.id || user?._id;
  const isOwner = user => Boolean(idOf(user) && owners.has(idOf(user)));
  const roleFor = user => isOwner(user) ? 'admin' : normalizeRole(user?.role);
  const permissionsFor = user => [...grants[roleFor(user)]];
  const has = (user, permission) => permissionsFor(user).includes(permission);
  const hasAnyManagement = user => roleFor(user) !== 'student';
  return { isOwner, roleFor, permissionsFor, has, hasAnyManagement };
}
