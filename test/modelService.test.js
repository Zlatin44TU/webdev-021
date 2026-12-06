import test from 'node:test';
import assert from 'node:assert/strict';
import { createModelService } from '../src/services/modelService.js';

test('AC-6 rejects empty model input', async () => {
  const service = createModelService({ apiKey: '', modelName: 'test' });
  await assert.rejects(() => service.suggest({ text: ' ' }), (error) => error.status === 400);
});

test('AC-6 returns a deterministic fallback without a key', async () => {
  const service = createModelService({ apiKey: '', modelName: 'test' });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
  assert.match(result.suggestion, /lab slot/);
});

test('AC-6 parses a provider suggestion', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Prepare database lab' }] } }] }) }),
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'model');
  assert.equal(result.suggestion, 'Prepare database lab');
});

test('AC-6 falls back when provider data is unusable', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => ({ ok: false, status: 429 }),
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
});

test('AC-6 falls back when provider returns no text', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => ({ ok: true, json: async () => ({ candidates: [] }) }),
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
});

test('AC-6 falls back when provider returns incomplete data', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{}] } }] }) }),
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
});

test('AC-6 falls back when provider omits candidates', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => ({ ok: true, json: async () => ({}) }),
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
});

test('AC-6 falls back when provider omits candidate content', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => ({ ok: true, json: async () => ({ candidates: [{}] }) }),
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
});

test('AC-6 falls back when provider has no parts', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [] } }] }) }),
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
});

test('AC-6 falls back when provider throws', async () => {
  const service = createModelService({
    apiKey: 'key',
    modelName: 'test',
    fetchImpl: async () => { throw new Error('network unavailable'); },
  });
  const result = await service.suggest({ text: 'Database exam' });
  assert.equal(result.source, 'fallback');
});
