export type TurnstileMode = 'check' | 'skip' | 'unavailable';

/** Production sign-in cannot open without a secret. A configured secret is always checked. */
export function turnstileMode(nodeEnv: string | undefined, secret: string | undefined): TurnstileMode {
  const present = Boolean(secret?.trim());
  if (nodeEnv === 'production' && !present) return 'unavailable';
  if (present) return 'check';
  return 'skip';
}

export interface SiteverifyResult {
  success?: boolean;
}

export function cloudflareTurnstile(
  secret: string,
  post: (body: URLSearchParams) => Promise<SiteverifyResult> = postSiteverify,
) {
  return {
    async allows(token: string): Promise<boolean> {
      if (!token.trim()) return false;
      try {
        const result = await post(new URLSearchParams({ secret, response: token }));
        return result.success === true;
      } catch {
        return false;
      }
    },
  };
}

async function postSiteverify(body: URLSearchParams): Promise<SiteverifyResult> {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  return await response.json() as SiteverifyResult;
}
