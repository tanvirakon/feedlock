// Pure helpers shared by the background worker, content script and popup.
// Only background.js ever WRITES state; everyone else just reads it.
globalThis.FeedLockRules = (() => {
  const DEFAULT_STATE = Object.freeze({
    feedVisibleUntil: 0, // epoch ms; feed is shown while Date.now() < this
    lastShowAt: 0,       // epoch ms of the most recent show (for cooldown)
    usesDay: "",         // local "YYYY-MM-DD" that usesCount belongs to
    usesCount: 0
  });

  function dayKey(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function normalize(raw) {
    return { ...DEFAULT_STATE, ...(raw || {}) };
  }

  // Derive everything the UI needs from stored state + current time.
  function status(rawState, now) {
    const cfg = globalThis.FEEDLOCK_CONFIG;
    const s = normalize(rawState);
    const usesToday = s.usesDay === dayKey(now) ? s.usesCount : 0;
    const visible = now < s.feedVisibleUntil;
    const cooldownLeft = s.lastShowAt ? Math.max(0, s.lastShowAt + cfg.COOLDOWN_MS - now) : 0;
    const usesLeft = Math.max(0, cfg.DAILY_LIMIT - usesToday);

    let blockedReason = null;
    if (visible) blockedReason = "visible";
    else if (usesLeft === 0) blockedReason = "limit";
    else if (cooldownLeft > 0) blockedReason = "cooldown";

    return {
      visible,
      sessionLeft: visible ? s.feedVisibleUntil - now : 0,
      usesToday,
      usesLeft,
      cooldownLeft,
      canShow: blockedReason === null,
      blockedReason
    };
  }

  return { DEFAULT_STATE, dayKey, normalize, status };
})();
