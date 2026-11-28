import { AccessToken } from './AccessToken.js';

export type SignInResult = 'granted' | 'rejected';

/**
 * The passphrase is checked only after Turnstile, when Turnstile is required.
 * A failure of either check is the same result, so the caller cannot tell them apart.
 */
export async function signIn(input: {
  passphrase: string;
  expected: string;
  turnstileToken: string;
  turnstileRequired: boolean;
  turnstileAllows: (token: string) => Promise<boolean>;
}): Promise<SignInResult> {
  if (input.turnstileRequired) {
    const allowed = await input.turnstileAllows(input.turnstileToken);
    if (!allowed) return 'rejected';
  }
  if (!AccessToken.passphraseMatches(input.passphrase, input.expected)) return 'rejected';
  return 'granted';
}
