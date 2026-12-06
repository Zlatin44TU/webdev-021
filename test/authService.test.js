import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { createAuthService } from '../src/services/authService.js';

test('AC-4 registration requires complete fields', async () => {
  const service = createAuthService({ findUserByEmail: async () => null });
  await assert.rejects(() => service.register({ email: '', password: '12345678', name: 'A' }), (error) => error.status === 400);
});

test('AC-4 rejects duplicate accounts', async () => {
  const service = createAuthService({ findUserByEmail: async () => ({ id: 1 }) });
  await assert.rejects(() => service.register({ email: 'a@example.com', password: '12345678', name: 'A' }), (error) => error.status === 409);
});

test('AC-4 enforces password length', async () => {
  const service = createAuthService({ findUserByEmail: async () => null });
  await assert.rejects(() => service.register({ email: 'a@example.com', password: 'short', name: 'A' }), (error) => error.status === 400);
});

test('AC-4 creates a local account', async () => {
  const service = createAuthService({
    findUserByEmail: async () => null,
    createUser: async (user) => ({ id: 1, ...user }),
  });
  const user = await service.register({ email: 'A@example.com', password: '12345678', name: 'A' });
  assert.equal(user.email, 'a@example.com');
});

test('AC-5 rejects invalid local credentials', async () => {
  const service = createAuthService({ findUserByEmail: async () => null });
  await assert.rejects(() => service.login({ email: 'none@example.com', password: '12345678' }), (error) => error.status === 401);
});

test('AC-5 rejects a wrong password', async () => {
  const passwordHash = await bcrypt.hash('12345678', 4);
  const service = createAuthService({ findUserByEmail: async () => ({ id: 1, password_hash: passwordHash }) });
  await assert.rejects(() => service.login({ email: 'A@example.com', password: 'wrongpass' }), (error) => error.status === 401);
});

test('AC-5 rejects login when password is missing', async () => {
  const passwordHash = await bcrypt.hash('12345678', 4);
  const service = createAuthService({ findUserByEmail: async () => ({ id: 1, password_hash: passwordHash }) });
  await assert.rejects(() => service.login({ email: 'A@example.com' }), (error) => error.status === 401);
});

test('AC-5 accepts valid local credentials', async () => {
  const passwordHash = await bcrypt.hash('12345678', 4);
  const user = { id: 1, email: 'a@example.com', password_hash: passwordHash };
  const service = createAuthService({ findUserByEmail: async () => user });
  assert.equal((await service.login({ email: 'A@example.com', password: '12345678' })).id, 1);
});
