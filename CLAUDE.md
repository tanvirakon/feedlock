# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

FeedLock: a personal Manifest V3 browser extension (Chrome / Edge / Brave) modelled on the Unhook YouTube extension, plus a self-control lock on the YouTube home feed. Plain JS, no build step, no dependencies, no tests. The set of always-hidden features mirrors the owner's original Unhook settings (listed in `popup/popup.html` under "Always hidden").

## Running / developing

- Load: open `chrome://extensions` (or `edge://extensions`, `brave://extensions`), turn on Developer mode, then "Load unpacked" on the repo root.
- After editing, click reload on the extension card, then refresh YouTube tabs (content scripts and CSS don't hot-reload).
- Debugging: use "Inspect views: service worker" on the extension card for `background.js`. State lives in `chrome.storage.local` under the key `feedlock`.
- Syntax check: `node --check src/background.js` (and the same for the other files).
- For manual testing of the timers, temporarily shrink the constants in `src/config.js`, and restore them afterwards.

## Architecture

- **Hardcoded by design.** Only the home feed is controllable. Every other hiding feature is unconditional CSS in `src/hide.css`, chosen to match the screenshots. Features that are OFF in the screenshots (comments, live chat, autoplay, etc.) are intentionally not implemented. Do not add a settings UI, feature toggles, or a master on/off switch.
- **Limits live only in `src/config.js`** (`DAILY_LIMIT=3`, `COOLDOWN_MS=6h`, `SESSION_MS=10min`). The owner wants changing them to require editing code. Never expose them in the popup or an options page.
- **Single writer.** `src/background.js` (service worker) is the only code that writes state, and it enforces the rules on `requestShow`. The popup only sends messages (`requestShow`, `hideNow`) and reads storage. Keep enforcement in the background so the UI can't bypass it.
- **Shared logic.** `src/rules.js` (`FeedLockRules.status(state, now)`) derives everything (uses left, cooldown, blocked reason) from stored state plus the clock. It's loaded via `importScripts` in the worker, as a content script, and via `<script>` in the popup, and it shares config through `globalThis.FEEDLOCK_CONFIG`.
- **Rule semantics.** Showing the feed uses one daily credit (resets at local midnight via `dayKey`). The cooldown is measured from the start of the last show and carries across midnight. Hiding, whether manual or by auto-hide, is free.
- **Feed visibility.** `src/content.js` runs at `document_start` and fails closed: it adds `feedlock-feed-hidden` to `<html>` immediately and removes it only while `now < feedVisibleUntil`. It sets its own timer to re-hide, so it doesn't rely on the service worker being awake. `chrome.alarms` also clears the state when the session ends, and `reconcile()` on startup tidies up stale sessions.
- **CSS-first hiding** means YouTube's SPA navigation needs no DOM observers. When YouTube changes markup, fix the selectors in `src/hide.css`, which is the main maintenance point. Some selectors match English labels (`title="Shorts"`).
- **In-player recommendations** (end-of-video grid etc.) are the one JS-driven exception: `src/endscreen.js` flags any overlay inside `.html5-video-player` that links to a *different* video with `data-feedlock-hidden` (hidden by `hide.css`), because YouTube's end-screen class names change too often for CSS alone.
