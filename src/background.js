// Service worker: the single writer of FeedLock state. All rule enforcement happens here,
// so the popup cannot bypass limits.
importScripts("config.js", "rules.js");

const CFG = globalThis.FEEDLOCK_CONFIG;
const R = globalThis.FeedLockRules;
const ALARM = "feedlock-autohide";

async function getState() {
  const { feedlock } = await chrome.storage.local.get("feedlock");
  return R.normalize(feedlock);
}

async function setState(state) {
  await chrome.storage.local.set({ feedlock: state });
}

async function requestShow() {
  const now = Date.now();
  const state = await getState();
  const st = R.status(state, now);
  if (!st.canShow) return { ok: false, reason: st.blockedReason, status: st };

  const today = R.dayKey(now);
  const next = {
    ...state,
    feedVisibleUntil: now + CFG.SESSION_MS,
    lastShowAt: now,
    usesDay: today,
    usesCount: (state.usesDay === today ? state.usesCount : 0) + 1
  };
  await setState(next);
  await chrome.alarms.create(ALARM, { when: next.feedVisibleUntil });
  return { ok: true, status: R.status(next, now) };
}

async function hideNow() {
  const state = await getState();
  await setState({ ...state, feedVisibleUntil: 0 });
  await chrome.alarms.clear(ALARM);
  return { ok: true, status: R.status({ ...state, feedVisibleUntil: 0 }, Date.now()) };
}

// On browser start / extension reload: expire stale sessions or re-arm the alarm.
async function reconcile() {
  const state = await getState();
  if (!state.feedVisibleUntil) return;
  if (Date.now() >= state.feedVisibleUntil) {
    await setState({ ...state, feedVisibleUntil: 0 });
  } else {
    await chrome.alarms.create(ALARM, { when: state.feedVisibleUntil });
  }
}

chrome.runtime.onStartup.addListener(reconcile);
chrome.runtime.onInstalled.addListener(reconcile);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) hideNow();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handlers = { requestShow, hideNow };
  const fn = handlers[msg && msg.type];
  if (!fn) return false;
  fn().then(sendResponse, (err) => sendResponse({ ok: false, reason: String(err) }));
  return true; // async response
});
