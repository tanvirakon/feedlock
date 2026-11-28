const CFG = globalThis.FEEDLOCK_CONFIG;
const R = globalThis.FeedLockRules;
const $ = (id) => document.getElementById(id);

let state = R.normalize(null);

function fmt(ms) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function render() {
  const st = R.status(state, Date.now());

  $("feedState").textContent = st.visible ? "Shown" : "Hidden";
  $("feedState").classList.toggle("shown", st.visible);

  $("countdown").hidden = !st.visible;
  if (st.visible) $("countdown").textContent = fmt(st.sessionLeft);

  $("usesLeft").textContent = `${st.usesLeft} / ${CFG.DAILY_LIMIT}`;

  $("cooldownRow").hidden = st.visible || st.cooldownLeft === 0 || st.usesLeft === 0;
  $("cooldown").textContent = fmt(st.cooldownLeft);

  $("showBtn").hidden = st.visible;
  $("hideBtn").hidden = !st.visible;
  $("showBtn").disabled = !st.canShow;

  const reasons = {
    limit: "Daily limit reached. Resets at midnight.",
    cooldown: "On cooldown."
  };
  $("reason").textContent = reasons[st.blockedReason] || "";
}

async function load() {
  const { feedlock } = await chrome.storage.local.get("feedlock");
  state = R.normalize(feedlock);
  render();
}

$("showBtn").addEventListener("click", async () => {
  $("showBtn").disabled = true;
  await chrome.runtime.sendMessage({ type: "requestShow" });
  await load();
});

$("hideBtn").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "hideNow" });
  await load();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.feedlock) {
    state = R.normalize(changes.feedlock.newValue);
    render();
  }
});

load();
setInterval(render, 1000);
