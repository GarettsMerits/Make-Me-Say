/**
 * Passphrase gate component that handles authentication before allowing
 * access to the main application. Provides a simple password-based entry
 * system. The server keeps the credential in an HttpOnly cookie.
 *
 * Reads `isDarkMode` from the UI store so the user's previously-saved
 * preference is honoured on the login screen before they reach the app.
 */
import React, { useEffect, useState } from 'react';
import { verifyPassphrase } from '../utils/api';
import { useUIStore } from '../store';

interface PassphraseGateProps {
  /** Called after the server has set the access cookie. */
  onAuthenticated: () => void;
}

const TURNSTILE_SITE_KEY = process.env.REACT_APP_TURNSTILE_SITE_KEY ?? '';

interface TurnstileApi {
  render: (element: HTMLElement, options: { sitekey: string; size?: 'flexible'; callback: (token: string) => void }) => void;
}

const PassphraseGate: React.FC<PassphraseGateProps> = ({ onAuthenticated }) => {
  const [input, setInput] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const turnstileHost = React.useRef<HTMLDivElement>(null);
  const { isDarkMode } = useUIStore();

  // Apply/remove the 'dark' class on <html> so Tailwind dark-mode utilities work
  // before the main application mounts (which does the same thing once logged in).
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !turnstileHost.current) return;
    let cancelled = false;
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => {
      const turnstile = (window as Window & { turnstile?: TurnstileApi }).turnstile;
      if (cancelled || !turnstile || !turnstileHost.current) return;
      turnstile.render(turnstileHost.current, {
        sitekey: TURNSTILE_SITE_KEY,
        size: 'flexible',
        callback: (token) => setTurnstileToken(token),
      });
    };
    document.body.appendChild(script);
    return () => {
      cancelled = true;
      script.remove();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      await verifyPassphrase(input, turnstileToken);
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full bg-gray-100 dark:bg-gray-900 flex items-center justify-center px-4">
      <div className="w-full min-w-0 max-w-sm overflow-hidden rounded-lg bg-white p-5 shadow-lg dark:bg-gray-800 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <input
              type="password"
              required
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
              placeholder="Enter passphrase"
            />
          </div>

          {TURNSTILE_SITE_KEY && (
            <div className="w-full min-w-0 overflow-hidden">
              <div ref={turnstileHost} />
            </div>
          )}

          {error && (
            <div className="text-red-500 dark:text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !input.trim() || (TURNSTILE_SITE_KEY !== '' && turnstileToken === '')}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Verifying...' : 'Submit'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PassphraseGate;