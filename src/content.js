// Runs at document_start on YouTube. Fails closed: the feed is hidden until storage
// says a show session is active. Static features are handled purely by hide.css.
(() => {
  const R = globalThis.FeedLockRules;
  const HIDDEN_CLASS = "feedlock-feed-hidden";
  const root = document.documentElement;
  let timer = null;

  root.classList.add(HIDDEN_CLASS);

  function apply(rawState) {
    const s = R.normalize(rawState);
    const now = Date.now();
    clearTimeout(timer);
    if (now < s.feedVisibleUntil) {
      root.classList.remove(HIDDEN_CLASS);
      // Re-hide locally on time, even if the service worker is asleep.
      timer = setTimeout(() => root.classList.add(HIDDEN_CLASS), s.feedVisibleUntil - now + 50);
    } else {
      root.classList.add(HIDDEN_CLASS);
    }
  }

  chrome.storage.local.get("feedlock").then(({ feedlock }) => apply(feedlock));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.feedlock) apply(changes.feedlock.newValue);
  });
})();
