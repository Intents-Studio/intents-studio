// App preferences — small behavior toggles persisted to localStorage.
// Kept separate from src/lib/appSettings.ts (auction-specific, unrelated feature)
// and from theme (handled by src/context/theme-provider.tsx) and language
// (src/context/language-provider.tsx), which already have their own storage.

const STORAGE_KEY = 'ip.preferences.v1';

export interface Preferences {
  /** Enter sends the message; Shift+Enter still inserts a newline either way. */
  sendOnEnter: boolean;
  /** Auto-expand a message's reasoning panel the moment thinking tokens start arriving. */
  showReasoningByDefault: boolean;
  /** Render the response as it streams in, vs. only showing it once complete. */
  streamTokens: boolean;
  /** Start the local inference server automatically when the app launches. */
  localServerAutoStart: boolean;
}

const DEFAULTS: Preferences = {
  sendOnEnter: true,
  showReasoningByDefault: true,
  streamTokens: true,
  localServerAutoStart: false,
};

export function getPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    return { ...DEFAULTS, ...parsed };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePreferences(patch: Partial<Preferences>): Preferences {
  const next = { ...getPreferences(), ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — non-fatal */
  }
  return next;
}
