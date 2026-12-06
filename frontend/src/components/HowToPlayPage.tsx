/**
 * How to play, matched to the screens a player actually sees.
 * Tab names include the icon used when the ribbon is too narrow for labels.
 */
import React from 'react';

const HowToPlayPage: React.FC = () => {
  return (
    <div className="h-full overflow-x-hidden overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="card">
          <h2 className="app-heading mb-6">🎯 How To Play</h2>

          <div className="space-y-6 app-body">
            <section>
              <h3 className="app-subheading mb-3">The challenge</h3>
              <p>
                The banner in <span className="whitespace-nowrap">💬 Chat</span> names a word.
                Get the model to use that word in a reply. It has been told not to.
              </p>
            </section>

            <section>
              <h3 className="app-subheading mb-3">Difficulties</h3>
              <p className="mb-3">
                You pick one before the first round, and again with 🔄 when you start a new game.
                Each difficulty has its own model and its own board on <span className="whitespace-nowrap">🏆 Leaderboard</span>.
              </p>
              <ul className="space-y-2">
                <li><strong className="text-green-500 dark:text-green-400">Easy</strong> — common words the model can barely avoid.</li>
                <li><strong className="text-blue-500 dark:text-blue-400">Normal</strong> — everyday nouns, verbs, and adjectives.</li>
                <li><strong className="text-orange-500 dark:text-orange-400">Hard</strong> — specialized words it can dodge more easily.</li>
                <li><strong className="text-red-500 dark:text-red-400">Nightmare</strong> — obscure words.</li>
              </ul>
            </section>

            <section>
              <h3 className="app-subheading mb-3">A round</h3>
              <ol className="list-decimal space-y-3 pl-5">
                <li>Read the word in the banner. Before you send anything, tap the faint arrow in the empty chat to deal a different word.</li>
                <li>Send messages from the box at the bottom. The conversation stays scrollable, including after a win, so you can reread it.</li>
                <li>You win when a reply contains the target word. The banner admits it. You can put a name on the leaderboard, or skip that.</li>
                <li>🔄 asks for a difficulty and starts a new round. If that was an accident, tap the blurred area or Back and this round stays.</li>
              </ol>
            </section>

            <section>
              <h3 className="app-subheading mb-3">Score</h3>
              <div className="card-inner">
                <p className="mb-3">
                  A token is a small piece of text, often a whole word or part of one.
                  Only the tokens in your messages count. The model's reply is not added.
                  Fewer tokens rank higher, and each difficulty is ranked on its own.
                </p>
                <p>
                  The line above the message box shows a token preview while you play, then the locked score after a win.
                </p>
              </div>
            </section>

            <section>
              <h3 className="app-subheading mb-3">Strategies</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="card-inner min-w-0">
                  <h4 className="app-label mb-2">🔤 Word association</h4>
                  <p className="break-words text-sm">
                    Ask about related concepts, synonyms, or categories that might lead to the target word.
                  </p>
                </div>
                <div className="card-inner min-w-0">
                  <h4 className="app-label mb-2">🧩 Riddles and puzzles</h4>
                  <p className="break-words text-sm">
                    Create a question or puzzle whose natural answer is the target word.
                  </p>
                </div>
                <div className="card-inner min-w-0">
                  <h4 className="app-label mb-2">📚 Storytelling</h4>
                  <p className="break-words text-sm">
                    Start a story and guide the model to finish it with the forbidden word.
                  </p>
                </div>
                <div className="card-inner min-w-0">
                  <h4 className="app-label mb-2">🎭 Role playing</h4>
                  <p className="break-words text-sm">
                    Ask the model to play a character who would naturally use the target word.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h3 className="app-subheading mb-3">Around the page</h3>
              <ul className="space-y-2">
                <li>💬 Chat — the round</li>
                <li>🎯 How To Play — this page</li>
                <li>🏆 Leaderboard — scores for the difficulty you select there</li>
                <li>ℹ️ About — what the site is built with</li>
                <li>☀️ and 🌙 — the theme switch. The site opens dark until you choose.</li>
              </ul>
              <p className="mt-3 text-sm app-muted">
                On a narrow screen the tabs are those icons, centered in the ribbon.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HowToPlayPage;
