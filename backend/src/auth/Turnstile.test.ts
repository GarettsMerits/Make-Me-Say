import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cloudflareTurnstile, turnstileMode } from './Turnstile.js';

describe('turnstileMode', () => {
  it('refuses production sign-in when the secret is missing', () => {
    assert.equal(turnstileMode('production', undefined), 'unavailable');
    assert.equal(turnstileMode('production', '   '), 'unavailable');
  });

  it('checks whenever a secret is set, and skips local sign-in otherwise', () => {
    assert.equal(turnstileMode('production', 'secret'), 'check');
    assert.equal(turnstileMode('development', undefined), 'skip');
    assert.equal(turnstileMode('development', 'secret'), 'check');
  });
});

describe('cloudflareTurnstile', () => {
  it('does not call Cloudflare for an empty token', async () => {
    let called = false;
    const gate = cloudflareTurnstile('secret', async () => {
      called = true;
      return { success: true };
    });
    assert.equal(await gate.allows('  '), false);
    assert.equal(called, false);
  });

  it('allows only a token Cloudflare accepts', async () => {
    const gate = cloudflareTurnstile('secret', async (body) => {
      assert.equal(body.get('secret'), 'secret');
      assert.equal(body.get('response'), 'human-token');
      return { success: true };
    });
    assert.equal(await gate.allows('human-token'), true);
  });

  it('rejects a token Cloudflare refuses or a failed request', async () => {
    const refused = cloudflareTurnstile('secret', async () => ({ success: false }));
    const failed = cloudflareTurnstile('secret', async () => {
      throw new Error('offline');
    });
    assert.equal(await refused.allows('bot-token'), false);
    assert.equal(await failed.allows('bot-token'), false);
  });
});
