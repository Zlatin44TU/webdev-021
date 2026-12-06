import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionCookie, readSessionCookie, createState, verifyState, sha256Challenge } from '../src/auth/session.js';

test('session cookie round-trips and rejects tampering', () => {
  const secret = 'test-secret';
  const cookie = createSessionCookie({ id: 1, email: 'a@example.com', name: 'A' }, secret);
  assert.equal(readSessionCookie(cookie, secret).email, 'a@example.com');
  assert.equal(readSessionCookie(`${cookie}x`, secret), null);
  assert.equal(readSessionCookie('bad', secret), null);
  assert.equal(readSessionCookie(null, secret), null);
});

test('AC-8 OAuth state and PKCE helpers verify values', () => {
  const secret = 'test-secret';
  const state = createState(secret);
  assert.equal(verifyState(state.value, state.signature, secret), true);
  assert.equal(verifyState(state.value, 'bad', secret), false);
  assert.equal(verifyState(null, null, secret), false);
  assert.match(sha256Challenge('verifier'), /^[A-Za-z0-9_-]+$/);
});
