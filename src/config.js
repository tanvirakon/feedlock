// FeedLock rules. These are hardcoded ON PURPOSE: there is no UI to change them.
// If you want to change a limit, you have to come here, edit, and reload the extension.
globalThis.FEEDLOCK_CONFIG = Object.freeze({
  DAILY_LIMIT: 3,                  // "show feed" sessions per day (resets at local midnight)
  COOLDOWN_MS: 6 * 60 * 60 * 1000, // min gap between the starts of two show sessions
  SESSION_MS: 10 * 60 * 1000       // feed auto-hides this long after being shown
});
