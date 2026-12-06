/**
 * DifficultyDialog — modal shown when the player starts a new game or resets.
 *
 * When `isReset` is true the copy is flavoured as "change difficulty / new game".
 * A reset can be cancelled from the blurred area, the Back button, or Escape.
 * The first visit cannot be dismissed without selecting a difficulty.
 */
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Difficulty } from '../utils/api/types';

// ─── Difficulty metadata ──────────────────────────────────────────────────────

interface DifficultyOption {
  value: Difficulty;
  label: string;
  description: string;
  colour: string; // Tailwind text-colour class
}

const OPTIONS: DifficultyOption[] = [
  {
    value:       'easy',
    label:       'Easy',
    description: `Common words the AI almost can't avoid saying — "a", "the", "you", "and"…`,
    colour:      'text-green-500 dark:text-green-400',
  },
  {
    value:       'normal',
    label:       'Normal',
    description: 'Ubiquitous nouns, verbs, and adjectives — "car", "sky", "cook", "pretty"…',
    colour:      'text-blue-500 dark:text-blue-400',
  },
  {
    value:       'hard',
    label:       'Hard',
    description: 'Specialized words the AI can more easily avoid saying — "asphalt", "circuitry", "cuisine"…',
    colour:      'text-orange-500 dark:text-orange-400',
  },
  {
    value:       'nightmare',
    label:       'Nightmare',
    description: 'Obscure, highly specific words — "trunnion", "vulpine", "brigand", "amalgamation"…',
    colour:      'text-red-500 dark:text-red-400',
  },
];

// ─── Props ────────────────────────────────────────────────────────────────────

export interface DifficultyDialogProps {
  onConfirm: (difficulty: Difficulty) => void;
  /** Closes a reset without starting a new round. Absent on the first visit. */
  onCancel?: () => void;
  /** True when shown mid-game (reset). False on first visit. */
  isReset?: boolean;
  /** The difficulty currently active, pre-selects that option when resetting. */
  currentDifficulty?: Difficulty | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

const DifficultyDialog: React.FC<DifficultyDialogProps> = ({ onConfirm, onCancel, isReset = false, currentDifficulty }) => {
  const [selected, setSelected] = useState<Difficulty>(currentDifficulty ?? 'normal');
  const canCancel = isReset && !!onCancel;
  // The tap that opened the dialog must not also dismiss it.
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setInteractive(true), 350);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!canCancel || !onCancel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canCancel, onCancel]);

  const heading = isReset ? 'New Game' : 'Welcome!';
  const subheading = isReset
    ? 'Choose a difficulty for your next round, or keep the same one.'
    : 'Pick a difficulty to get started. You can change it any time by resetting.';
  const confirmLabel = isReset ? 'Start New Game' : "Let's Play!";

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        key="difficulty-backdrop"
        className="absolute inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto bg-black/50 px-4 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onPointerDown={canCancel && interactive ? onCancel : undefined}
      >
        {/* Dialog panel */}
        <motion.div
          key="difficulty-panel"
          className="my-4 max-h-[calc(100%-2rem)] w-full min-w-0 max-w-md overflow-x-hidden overflow-y-auto rounded-2xl bg-layer-2-light p-6 shadow-2xl space-y-5 dark:bg-layer-2-dark"
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {/* Header */}
          <div>
            <h2 className="text-xl font-bold app-heading">{heading}</h2>
            <p className="text-sm app-muted mt-1">{subheading}</p>
          </div>

          {/* Radio options */}
          <div className="space-y-2">
            {OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={[
                  'flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-colors',
                  selected === opt.value
                    ? 'bg-layer-3-light dark:bg-layer-3-dark ring-2 ring-blue-500'
                    : 'hover:bg-layer-3-light/60 dark:hover:bg-layer-3-dark/60',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="difficulty"
                  value={opt.value}
                  checked={selected === opt.value}
                  onChange={() => setSelected(opt.value)}
                  className="mt-0.5 accent-blue-500 shrink-0"
                />
                <div className="min-w-0">
                  <span className={`font-semibold ${opt.colour}`}>{opt.label}</span>
                  <p className="text-xs app-muted mt-0.5 leading-snug">{opt.description}</p>
                </div>
              </label>
            ))}
          </div>

          {/* Confirm */}
          <div className="flex flex-col gap-2">
            <motion.button
              type="button"
              onClick={() => onConfirm(selected)}
              whileTap={{ scale: 0.97 }}
              className="btn btn-primary w-full py-3 text-base font-semibold"
            >
              {confirmLabel}
            </motion.button>
            {canCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="btn btn-secondary w-full py-3 text-base font-semibold"
              >
                Back
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DifficultyDialog;
