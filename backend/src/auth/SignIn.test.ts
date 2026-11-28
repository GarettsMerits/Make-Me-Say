import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { signIn } from './SignIn.js';

describe('signIn', () => {
  const expected = 'PrefixNovember2026';

  it('rejects the passphrase when Turnstile does not allow the token', async () => {
    let saw = '';
    const result = await signIn({
      passphrase: expected,
      expected,
      turnstileToken: 'bot-token',
      turnstileRequired: true,
      turnstileAllows: async (token) => {
        saw = token;
        return false;
      },
    });
    assert.equal(saw, 'bot-token');
    assert.equal(result, 'rejected');
  });

  it('rejects a wrong passphrase after Turnstile allows the token', async () => {
    const result = await signIn({
      passphrase: 'nope',
      expected,
      turnstileToken: 'human-token',
      turnstileRequired: true,
      turnstileAllows: async () => true,
    });
    assert.equal(result, 'rejected');
  });

  it('grants access when Turnstile allows the token and the passphrase matches', async () => {
    const result = await signIn({
      passphrase: expected,
      expected,
      turnstileToken: 'human-token',
      turnstileRequired: true,
      turnstileAllows: async () => true,
    });
    assert.equal(result, 'granted');
  });

  it('does not ask Turnstile when the check is not required', async () => {
    let called = false;
    const result = await signIn({
      passphrase: expected,
      expected,
      turnstileToken: '',
      turnstileRequired: false,
      turnstileAllows: async () => {
        called = true;
        return false;
      },
    });
    assert.equal(called, false);
    assert.equal(result, 'granted');
  });
});
