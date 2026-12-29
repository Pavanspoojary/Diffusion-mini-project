import test from 'node:test';
import assert from 'node:assert/strict';
import { facultyProfileFor, parseCollegeEmail, DEPT_CODE_MAP } from './collegeAuth.js';
import { INITIAL_LECTURERS, BRANCH_PROFILES } from '../data/lecturersData.js';

const profiles = [...INITIAL_LECTURERS, ...BRANCH_PROFILES];

test('listed personal addresses resolve uniquely, regardless of email suffix and directory order', () => {
  for (const lecturer of INITIAL_LECTURERS) {
    const email = lecturer.contact.email;
    if (!email.endsWith('@sode-edu.in')) continue;
    assert.equal(facultyProfileFor(profiles, ' ' + email.toUpperCase() + ' '), lecturer, email);
  }
});

test('department aliases only resolve to the matching HOD profile', () => {
  for (const [code, branch] of Object.entries(DEPT_CODE_MAP)) {
    const address = code + '@sode-edu.in';
    assert.equal(parseCollegeEmail(address).role, 'HOD');
    assert.equal(facultyProfileFor(profiles, address)?.id, 'branch-' + branch);
    assert.equal(facultyProfileFor(INITIAL_LECTURERS, address), null);
  }
});

test('unknown, duplicate, student and non-college accounts cannot claim a listing', () => {
  const email = 'sarvesh.ds@sode-edu.in';
  assert.equal(facultyProfileFor([...profiles, ...profiles], email), null);
  for (const address of ['unknown.cs@sode-edu.in', 'student.24ad001@sode-edu.in', 'sarvesh.ds@example.org']) {
    assert.equal(facultyProfileFor(profiles, address), null);
  }
});

test('Tejaswini’s personal account and the AI&DS office have different profiles', () => {
  const personal = facultyProfileFor(profiles, 'tejaswini.cs@sode-edu.in');
  assert.equal(personal.id, 'lec-aids-1');
  assert.equal(personal.branch, 'AI&DS');
  assert.equal(facultyProfileFor(profiles, 'ds@sode-edu.in').id, 'branch-AI&DS');
});
