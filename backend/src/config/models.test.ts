import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createModelRoster, OPENROUTER_MODELS } from './models.js';

describe('ModelRoster', () => {
  it('calls OpenRouter with one model per difficulty and reasoning off', () => {
    const roster = createModelRoster({ apiKey: 'sk-test', referer: 'https://play.example' });
    assert.equal(roster.name, 'openrouter');
    assert.equal(roster.modelFor('easy'), OPENROUTER_MODELS.easy);
    assert.equal(roster.modelFor('nightmare'), OPENROUTER_MODELS.nightmare);
    const call = roster.callFor('hard');
    assert.equal(call.baseUrl, 'https://openrouter.ai/api/v1');
    assert.equal(call.apiKey, 'sk-test');
    assert.equal(call.model, OPENROUTER_MODELS.hard);
    assert.equal(call.headers['HTTP-Referer'], 'https://play.example');
    assert.equal(call.headers['X-Title'], 'Make Me Say');
    assert.deepEqual(call.bodyExtras, { reasoning: { enabled: false } });
  });

  it('lets one difficulty override the default model', () => {
    const roster = createModelRoster({
      apiKey: 'sk-test',
      referer: 'https://play.example',
      overrides: { normal: 'qwen/qwen3.7-flash' },
    });
    assert.equal(roster.modelFor('normal'), 'qwen/qwen3.7-flash');
    assert.equal(roster.modelFor('easy'), OPENROUTER_MODELS.easy);
  });

  it('uses a custom base URL when one is set', () => {
    const roster = createModelRoster({
      apiKey: 'sk-test',
      referer: 'https://play.example',
      baseUrl: 'https://example.test/v1',
    });
    assert.equal(roster.callFor('easy').baseUrl, 'https://example.test/v1');
  });
});
