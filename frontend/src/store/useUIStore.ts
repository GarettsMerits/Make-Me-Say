/**
 * UI Preferences Store
 * 
 * Manages user interface settings like dark mode and page navigation.
 * These preferences are persisted to localStorage so they survive page refreshes.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PageType } from './types';
import type { Difficulty } from '../utils/api/types';

export type LeaderboardTab = Difficulty;

/**
 * UI Store State Interface
 * 
 * FOCUSED RESPONSIBILITY:
 * - Only handles UI-related state (dark mode, navigation)
 * - No game logic mixed in
 * - Clear, single purpose
 */
interface UIState {
  // ===== STATE =====
  isDarkMode: boolean;              // Dark mode toggle state
  /**
   * True after the visitor uses the theme toggle.
   * A stored light mode from before this flag existed was the old default,
   * not a choice, and comes back as dark mode.
   */
  themeChosen: boolean;
  currentPage: PageType;            // Currently active page/route
  /**
   * When set, LeaderboardPage will scroll to the row with this DB id and
   * apply a highlight style, then clear the value.
   */
  pendingHighlightId: number | null;
  /**
   * True once the player has confirmed a difficulty at least once.
   * The first visit already opens on How To Play. This flag only changes
   * the difficulty dialog from a welcome into a reset.
   */
  hasSeenGame: boolean;
  /** Leaderboard difficulty tab. Kept here so leaving the page does not reset it. */
  leaderboardTab: LeaderboardTab;
  
  // ===== ACTIONS =====
  toggleDarkMode: () => void;
  setCurrentPage: (page: PageType) => void;
  setPendingHighlightId: (id: number | null) => void;
  setHasSeenGame: () => void;
  setLeaderboardTab: (tab: LeaderboardTab) => void;
}

/**
 * Create UI preferences store
 * 
 * PERSISTENCE:
 * - Saves to localStorage under 'ui-preferences' key
 * - All UI state is persisted (users appreciate this!)
 */
export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // ===== INITIAL VALUES =====
      isDarkMode: true,
      themeChosen: false,
      currentPage: 'howtoplay',
      pendingHighlightId: null,
      hasSeenGame: false,
      leaderboardTab: 'normal',
      
      // ===== ACTION IMPLEMENTATIONS =====
      
      toggleDarkMode: () => set((state) => ({
        isDarkMode: !state.isDarkMode,
        themeChosen: true,
      })),
      
      setCurrentPage: (page) => set({ currentPage: page }),

      setPendingHighlightId: (id) => set({ pendingHighlightId: id }),

      setHasSeenGame: () => set({ hasSeenGame: true }),

      setLeaderboardTab: (leaderboardTab) => set({ leaderboardTab }),
    }),
    {
      name: 'ui-preferences',  // localStorage key
      version: 1,
      migrate: (persisted, version) => {
        const prior = (persisted ?? {}) as Partial<UIState>;
        if (version >= 1) return prior as UIState;
        return {
          ...prior,
          isDarkMode: true,
          themeChosen: prior.isDarkMode === true,
        };
      },
    }
  )
);

/**
 * USAGE EXAMPLE:
 * 
 * ```tsx
 * import { useUIStore } from './store';
 * 
 * function Navigation() {
 *   const { isDarkMode, toggleDarkMode } = useUIStore();
 *   
 *   return (
 *     <button onClick={toggleDarkMode}>
 *       {isDarkMode ? '☀️' : '🌙'}
 *     </button>
 *   );
 * }
 * ```
 */
