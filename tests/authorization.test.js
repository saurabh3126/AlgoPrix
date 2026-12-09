import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASSIGNABLE_ROLES, createAuthorization, normalizeRole } from '../server/authorization.js';

test('roles are allowlisted and missing or forged values fall back to student', () => {
  assert.deepEqual(ASSIGNABLE_ROLES, ['student', 'tpo', 'admin']);
  assert.equal(normalizeRole(), 'student');
  assert.equal(normalizeRole('owner'), 'student');
  assert.equal(normalizeRole('learner'), 'student');
  assert.equal(normalizeRole('admin'), 'admin');
});

test('admin has every platform control while TPO remains college scoped', () => {
  const authorization = createAuthorization({ ADMIN_USER_IDS: 'owner-id' });
  assert.deepEqual(authorization.permissionsFor({ id: 'student', role: 'student' }), []);
  assert.deepEqual(authorization.permissionsFor({ id: 'tpo', role: 'tpo' }), ['students.college.view', 'students.college.manage', 'cohorts.college.assign', 'analytics.college.view', 'announcements.college.manage', 'events.college.manage']);
  assert.equal(authorization.has({ id: 'admin', role: 'admin' }, 'roles.assign'), true);
  assert.equal(authorization.has({ id: 'admin', role: 'admin' }, 'system.manage'), true);
  assert.equal(authorization.has({ id: 'owner-id', role: 'student' }, 'roles.assign'), true);
  assert.equal(authorization.roleFor({ id: 'owner-id', role: 'student' }), 'admin');
});
