/**
 * What the public site is, and where the source lives.
 */
import React from 'react';

const REPO_URL = 'https://github.com/GarettsMerits/Make-Me-Say';

const AboutPage: React.FC = () => {
  return (
    <div className="h-full overflow-x-hidden overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="card">
          <h2 className="app-heading mb-4">ℹ️ About Make Me Say</h2>

          <div className="space-y-6 app-body">
            <p>
              Make Me Say is a game of getting a model to say a word it was told to avoid.
              A lower token count is a better score, and each difficulty keeps its own leaderboard.
            </p>

            <section>
              <h3 className="app-subheading mb-2">Tech stack</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card-inner">
                  <h4 className="app-label">Frontend</h4>
                  <ul className="text-sm space-y-1 text-gray-600 dark:text-gray-300">
                    <li>React and TypeScript</li>
                    <li>Tailwind CSS</li>
                    <li>Framer Motion</li>
                    <li>Zustand</li>
                  </ul>
                </div>
                <div className="card-inner">
                  <h4 className="app-label">Server</h4>
                  <ul className="text-sm space-y-1 text-gray-600 dark:text-gray-300">
                    <li>Node.js, Express, and TypeScript</li>
                    <li>MySQL</li>
                    <li>OpenRouter for every chat</li>
                    <li>Cloudflare Turnstile on sign-in</li>
                  </ul>
                </div>
              </div>
              <p className="mt-3 text-sm app-muted">
                The model key and the prompts stay on the server. Each difficulty calls a different OpenRouter model.
              </p>
            </section>

            <section>
              <h3 className="app-subheading mb-2">Source</h3>
              <p>
                The project is on GitHub:{' '}
                <a
                  href={REPO_URL}
                  className="text-blue-600 dark:text-blue-400 underline break-all"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GarettsMerits/Make-Me-Say
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
