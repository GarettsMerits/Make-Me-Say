import { useUIStore } from './useUIStore';

function savedPreferences(state: Record<string, unknown>, version?: number) {
  localStorage.setItem('ui-preferences', JSON.stringify({
    state: {
      currentPage: 'howtoplay',
      pendingHighlightId: null,
      hasSeenGame: true,
      leaderboardTab: 'hard',
      ...state,
    },
    ...(version === undefined ? {} : { version }),
  }));
}

beforeEach(() => {
  localStorage.clear();
});

describe('dark mode default', () => {
  it('starts dark when nothing has been saved', () => {
    jest.resetModules();
    const fresh = require('./useUIStore') as typeof import('./useUIStore');
    expect(fresh.useUIStore.getState().isDarkMode).toBe(true);
    expect(fresh.useUIStore.getState().themeChosen).toBe(false);
  });

  it('treats a previous visit that never used the toggle as no preference', async () => {
    savedPreferences({ isDarkMode: false }, 0);
    await useUIStore.persist.rehydrate();
    expect(useUIStore.getState().isDarkMode).toBe(true);
    expect(useUIStore.getState().themeChosen).toBe(false);
    expect(useUIStore.getState().leaderboardTab).toBe('hard');
  });

  it('keeps dark mode when an earlier visit had already turned it on', async () => {
    savedPreferences({ isDarkMode: true }, 0);
    await useUIStore.persist.rehydrate();
    expect(useUIStore.getState().isDarkMode).toBe(true);
    expect(useUIStore.getState().themeChosen).toBe(true);
  });

  it('keeps an explicit light-mode choice', async () => {
    savedPreferences({ isDarkMode: false, themeChosen: true }, 1);
    await useUIStore.persist.rehydrate();
    expect(useUIStore.getState().isDarkMode).toBe(false);
    expect(useUIStore.getState().themeChosen).toBe(true);
  });

  it('records the toggle as the visitor preference', () => {
    useUIStore.setState({ isDarkMode: true, themeChosen: false });
    useUIStore.getState().toggleDarkMode();
    expect(useUIStore.getState().isDarkMode).toBe(false);
    expect(useUIStore.getState().themeChosen).toBe(true);
  });
});
