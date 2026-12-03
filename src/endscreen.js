// Hides recommendation overlays inside the video player (end-of-video grid, paused
// "more videos", etc.) without depending on YouTube's class names, which keep changing:
// any link inside the player that points to a DIFFERENT video gets its whole overlay hidden.
(() => {
  const ATTR = "data-feedlock-hidden";
  // Player controls that legitimately link to videos (title, next button) are left alone.
  const KEEP = ".ytp-chrome-top, .ytp-chrome-bottom, .ytp-title";

  function videoIdOf(href) {
    try {
      const u = new URL(href, location.href);
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/);
      return m ? m[1] : null;
    } catch {
      return null;
    }
  }

  function scan() {
    const current = videoIdOf(location.href);
    for (const player of document.querySelectorAll(".html5-video-player")) {
      for (const a of player.querySelectorAll(`a[href]:not([${ATTR}] a)`)) {
        if (a.closest(KEEP)) continue;
        const id = videoIdOf(a.href);
        if (!id || id === current) continue;
        // Climb to the outermost overlay that doesn't contain the <video> itself.
        let node = a;
        while (
          node.parentElement &&
          node.parentElement !== player &&
          !node.parentElement.querySelector("video")
        ) {
          node = node.parentElement;
        }
        node.setAttribute(ATTR, "");
      }
    }
  }

  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      scan();
    }, 150);
  }

  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href"]
  });
  document.addEventListener("ended", schedule, true);
  document.addEventListener("pause", schedule, true);
})();
