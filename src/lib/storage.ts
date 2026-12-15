import { createInitialSeedState, STATE_VERSION } from '../data/seedData';
import { SkillSwapState } from '../types/skillswap';

const STORAGE_KEY = 'skillswap_demo_state_v1';
const THEME_KEY = 'skillswap_theme_preference';

export function loadSkillSwapState(): SkillSwapState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      saveSkillSwapState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<SkillSwapState>;
    if (
      !parsed ||
      parsed.version !== STATE_VERSION ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.transactions) ||
      typeof parsed.activeMemberId !== 'string'
    ) {
      const seed = createInitialSeedState();
      saveSkillSwapState(seed);
      return seed;
    }
    const loaded = parsed as SkillSwapState;
    return {
      ...loaded,
      members: loaded.members.map((m) =>
        m.id === 'member-gaurav' && !m.rollNumber ? { ...m, rollNumber: '2601030072' } : m
      ),
    };
  } catch {
    return createInitialSeedState();
  }
}

export function saveSkillSwapState(state: SkillSwapState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private-browsing exceptions gracefully
  }
}

export function resetSkillSwapState(): SkillSwapState {
  const fresh = createInitialSeedState(new Date());
  saveSkillSwapState(fresh);
  return fresh;
}

export type ThemeMode = 'light' | 'dark';

export function loadThemePreference(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // fallback to light
  }
  return 'light';
}

export function saveThemePreference(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    // ignore
  }
}
