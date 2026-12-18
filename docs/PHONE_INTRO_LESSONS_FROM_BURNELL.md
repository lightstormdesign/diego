# Phone intro & scroll world: everything we learned on Burnell's site

For: Diego Yirath's site (same setup: React + full-screen portal loop video → tap to enter → transition video → parallax scroll world).
Source site: `lightstormdesign/burnellwebsite` (CRA + Tailwind, `frontend/`, hosted on **Vercel**). The phone version lives in `frontend/src/components/site/WorldHome.jsx`; the desktop version in `DesktopWorld.jsx`; media paths in `frontend/src/data/site.js` (`MOBILE_HOME_MEDIA`).

**How to read this:** every fix below names its source.
- **[code]**: copied from the code running on Burnell's live site today.
- **[commit]**: from the commit that made the fix, which records what the bug was.
- **[notes]**: from my running notes of our conversation. The oldest part of the chat didn't survive a container change, so these are summaries rather than word-for-word recall, and are marked as such.

**The big picture first, so the rest makes sense.** Almost every phone bug we fought was iPhone Safari, and almost all of it was the **transition video**. Android Chrome was not where the pain was: we never logged an Android-only bug in the intro. iOS has a handful of video quirks, each fixed with a specific guard:
- it ignores `preload`
- it sometimes freezes a video's picture while its clock keeps running
- it reports "playing" before anything is on screen
- it draws untagged video in different colours
- it treats a full-screen video with nothing on top specially

Burnell said, about the mobile transition once it was finally stable: *"the plane leak is working almost 100%… don't change it anymore."* The lesson: copy the guards as a set, and don't "simplify" them.

---

## 0. The phase model (context the other chat needs)

```
portal      intro clip plays once → hold loop runs until the tap ("Tap to Enter")
transition  the whip-pan / water-drop video (≈5s)
world       the parallax layers, starting exactly on the video's last frame
```

Three continuity rules make the hand-offs invisible:
1. The intro's **last frame = the loop's first frame**.
2. The transition's **first frame = the loop's first frame** (so the tap can't jump).
3. The transition's **last frame = the world's landing composite** (the layers at their start positions), so the video can fade over an identical picture.

[code] Header comment of `WorldHome.jsx`.

---

## 1. Loading the page with no flashes

### What shows first
- **Body/page background: black.** The portal is a full-screen `<button>` with `bg-black` (`fixed inset-x-0 top-0 z-40`, height `100lvh`), and `index.html` has `<meta name="theme-color" content="#000000">`. [code]
- **The portal videos are invisible (opacity 0, so you see black) until the intro has really drawn a frame**, then everything fades in over 0.6s. There's a 3s fallback in case nothing ever plays. [code, commit `7d19acd`]

```jsx
// The portal's videos stay hidden (black) until the intro has actually
// drawn a frame: a still fallback shown first jumped when the intro's 3D
// move kicked in. If the intro can't play (Low Power Mode), the loop's
// still shows instead, and nothing moves.
const [mediaShown, setMediaShown] = useState(false);
useEffect(() => {
  if (introDone) setMediaShown(true);
  const t = setTimeout(() => setMediaShown(true), 3000);
  return () => clearTimeout(t);
}, [introDone]);

<div className="absolute inset-0" style={{ opacity: mediaShown ? 1 : 0, transition: "opacity 0.6s ease" }}>
  <video ref={loopRef}  className="absolute inset-0 h-full w-full object-cover"
         src={MEDIA.portalLoop}  poster={MEDIA.portalLoopPoster} muted loop playsInline preload="auto" tabIndex={-1} />
  <video ref={introRef} className="absolute inset-0 h-full w-full object-cover"
         style={{ opacity: introDone ? 0 : 1 }}
         src={MEDIA.portalIntro} poster={MEDIA.portalIntroPoster} muted playsInline preload="auto"
         onPlaying={(e) => { warmSoon(); afterFirstFrame(e.currentTarget, () => setMediaShown(true)); }}
         onEnded={handleIntroEnded} tabIndex={-1} />
</div>
```

- **Both posters are the loop's first frame**, re-exported from the current loop file:
  - `portalIntroPoster` and `portalLoopPoster` both point to `/burnell-portal-loop-mobile.webp?v=2`. [code, commit `c4dc9c9`]

### The "first real frame" detector (used everywhere)
iOS fires `playing` before a frame is actually on screen. Remove a cover on `playing` and you get a flash of black, or of whatever is underneath. So nothing is ever uncovered until this says a frame is really showing: [code]

```js
// Run cb once the video has actually put a frame on screen (not just
// started), so whatever is covering it can be removed without a flash.
// Whichever signal comes first: a presented frame, playback moving past
// zero, or a short timeout. (iOS Safari doesn't always report presented
// frames, and nothing here may ever wait on just one signal.)
const FRAME_WAIT_MAX_MS = 150;
const afterFirstFrame = (v, cb) => {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    v.removeEventListener("timeupdate", onTime);
    clearTimeout(t);
    cb();
  };
  const onTime = () => v.currentTime > 0 && go();
  v.addEventListener("timeupdate", onTime);
  const t = setTimeout(go, FRAME_WAIT_MAX_MS);
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(go);
};
```

### Intro → loop with no black gap
The intro holds its last frame, which is identical to the loop's first, until the loop is really on screen underneath it. Only then does the intro hide. [code]

```js
const handleIntroEnded = () => {
  introEndedRef.current = true;
  const loop = loopRef.current;
  if (!loop) return setIntroDone(true);
  try { loop.currentTime = 0; } catch (e) {}
  loop.play()
    .then(() => afterFirstFrame(loop, () => setIntroDone(true)))
    .catch(() => setIntroDone(true));
};
```

### The portal gets the connection to itself first
Nothing past the portal starts downloading until the intro has been playing for 800ms (`WARM_DELAY_MS`), or after 3.5s if it never plays (`WARM_FALLBACK_MS`, the Low Power Mode case). [code]

### Fade timings
| Element | Timing |
|---|---|
| Portal media fade-in after the first real frame | 0.6s |
| Logo + "Tap to Enter" fading out on tap | 0.3s |
| Portal opacity during the hand-off to the transition | 0.15s linear |
| Portal fading over the world | 0.7s |
| Transition's last frame fading over the world, once the layers have loaded | opacity 0.9s, filter 1.2s (it sits blurred 6px at brightness 0.5 until then) |
| Layers-not-loaded fallback | 6s |

[code]

### The flashes we hit, and the fix for each
1. **Fallback image shifting before the intro.** [commit `c4dc9c9`, `7d19acd`; notes]
   - Symptom: Burnell "shifts in the first second".
   - Cause: the poster was the intro's own first frame, which then shifted to the loop's composition. Even with a matching poster, a still that shows first visibly jumps when the intro's 3D camera move starts.
   - Fix: both posters became the loop's first frame, and then the videos stay black until the intro has drawn, fading in over 0.6s. No visible still at all.
2. **Top of the screen flashing bright on tap**, the long one. We went through several rounds:
   - (a) **Cause:** the portal darkens the top and bottom with CSS gradients (so the logo and button read). The transition video had no such shading, so the sky jumped brighter on tap, measured 142 → 165 on a 0–255 scale. [commit `539ebe3`]
   - (b) **Tried:** a CSS gradient overlay over the transition's start that eased off. **That itself flashed on iPhone**, so it was removed. [commit `752e995` added it, `6406c64` removed it]
   - (c) **Tried:** a colour grade baked into the video. The re-encode came out **without BT.709 colour tags**, and iPhone Safari draws untagged video in different, brighter colours, so it still flashed. [commit `2ff601c`, `0f007de`]
   - (d) **Worked (video side):** bake the portal's exact shading into the transition's first 1.2s, applied with **ffmpeg directly on the original file** (no round trip through RGB images), **keeping the BT.709 tags**, using the original encoder settings. [commit `539ebe3` + `2ff601c`]
   - (e) **Worked (code side), the last piece:** the shading divs had been sitting *inside* the wrapper that fades the logo out over 0.3s on tap. But the portal itself stays up until the transition has drawn its first frame, which on iPhone takes a moment. In that gap the loop's bright sky showed uncovered. The fix moved the shading **outside** that wrapper, so it hands over together with the portal. [commit `46e335d`]
     - How we found it [notes]: we simulated a 0.6s play delay in a test browser. The flash only appears when the video starts late, which is exactly what iPhones do.

```jsx
{/* The shading stays put until the portal itself hands over (it used
    to fade with the logo below, which uncovered the loop's bright sky
    for a moment on tap; the transition's first frames carry the same
    shading) */}
<div aria-hidden className="animate-cine-shade absolute inset-x-0 top-0 h-[34%]"
     style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.45), transparent)" }} />
<div aria-hidden className="animate-cine-shade absolute inset-x-0 bottom-0 h-[24%]"
     style={{ background: "linear-gradient(to top, rgba(0,0,0,0.55), transparent)" }} />
<div className="absolute inset-0 flex flex-col items-center"
     style={{ opacity: phase === "portal" ? 1 : 0, transition: "opacity 0.3s ease" }}>
  {/* logo + Tap to Enter only in here */}
</div>
```

3. **Flash just before the landing (desktop).** [commit `2cae6be`]
   - Cause: a page-wide dimming layer switching off as the world arrived. Fix: removed it.
   - On desktop, the sideways shift at the same moment was the scrollbar appearing. Fix: the world scrolls with no scrollbar (`html.no-scrollbar`).

---

## 2. Low Power Mode / autoplay blocked on iOS

What Burnell's site does, and what fixed it: **no separate play button. Fail gracefully to the still, and let the tap do everything.** [code, commit `7d19acd`]
- In Low Power Mode, iOS refuses `video.play()` without a user gesture. Our `intro.play().catch(...)` catches the rejection and marks the intro done, so the page never waits on it.
- What shows is the **loop's poster**, which is the loop's first frame, and therefore also the transition's first frame. So the tap still looks seamless.
- The 3s `mediaShown` fallback makes sure the portal fades in even if no video ever plays.
- **The tap is a user gesture**, so inside it iOS *does* allow the muted transition video, and the song, to play, even in Low Power Mode. That's why "Tap to Enter" works with autoplay blocked.
- `prefers-reduced-motion` skips the intro, and the tap goes straight to the world.

```js
// Portal: intro once, then the hold loop. Autoplay can be refused (Low
// Power Mode); the posters cover that and the tap still works.
useEffect(() => {
  const intro = introRef.current;
  if (reduceMotion || !intro) { setIntroDone(true); return; }
  intro.play().catch(() => setIntroDone(true));
}, [reduceMotion]);

useEffect(() => {
  if (introDone && phase === "portal") loopRef.current?.play().catch(() => {});
}, [introDone, phase]);
```

**Note:** iOS shows its own grey play glyph over a `<video>` whose autoplay was refused only when the element has `controls` or isn't muted. Keep every portal video `muted playsInline` with **no `controls`** attribute. If Diego's design really wants a visible play affordance in Low Power Mode, the tap-to-enter button already is one. We never needed a second button.

---

## 3. Tap to enter: making the transition play reliably

### Preload by downloading the whole file into memory (a blob)
- **iOS ignores `preload`.** A network `<video>` can buffer mid-play, and on iPhone a mid-play stall is where freezes happen.
- So while the portal shows, we `fetch()` the whole transition into a blob, point the video at an object URL, and only call `load()`.
- The `<video>` element itself has `preload="none"`, so it never also downloads its own copy.
- If they tap before the download finishes, the download is aborted and it plays from the network. [code]

```js
// Once the portal is up, get the loop ready, and download the transition
// whole into memory and load it (load only: playing it briefly to warm it
// up, then pausing and rewinding it, is what made iOS freeze its picture
// partway through later). If it's tapped before the download finishes, it
// just plays from the network.
useEffect(() => {
  if (!warm) return;
  prime(loopRef.current, () => !introEndedRef.current); // priming is fine for the LOOP, never the transition
  const loadTransition = () => {
    const v = transitionRef.current;
    if (!v) return;
    v.preload = "auto";
    v.load();
  };
  let cancelled = false;
  const abort = typeof AbortController !== "undefined" ? new AbortController() : null;
  fetchAbortRef.current = abort;
  fetch(MEDIA.transition, abort ? { signal: abort.signal } : undefined)
    .then((r) => (r.ok ? r.blob() : Promise.reject()))
    .then((blob) => {
      const v = transitionRef.current;
      if (cancelled || enteringRef.current || !v) return;
      blobUrlRef.current = URL.createObjectURL(blob);
      v.src = blobUrlRef.current;
      loadTransition();
    })
    .catch(() => !cancelled && !enteringRef.current && loadTransition())
    .finally(() => !cancelled && setTransitionReady(true));
  return () => { cancelled = true; };
}, [warm]);
// and revoke the object URL on unmount
```

### The transition `<video>` element
It is **fully visible but underneath the portal** (z-30 under the portal's z-40). It is never `opacity: 0` while waiting, because **iOS doesn't draw an invisible video, so it never reports its first frame**, and the portal would never hand off. [code]

```jsx
<video
  ref={transitionRef}
  className="fixed inset-x-0 top-0 z-30 w-full object-cover"
  style={{
    height: "100lvh",
    opacity: phase === "world" && (layersReady || !transitionPlaying) ? 0 : 1,
    filter: phase === "world" ? "blur(6px) brightness(0.5)" : "none",
    transition: phase === "world" && transitionPlaying ? "opacity 0.9s ease, filter 1.2s ease" : "none",
    pointerEvents: "none",
  }}
  src={MEDIA.transition}
  muted
  playsInline
  preload="none"
  onPlaying={(e) => {
    if (primingRef.current || !enteringRef.current) return;
    afterFirstFrame(e.currentTarget, () => setTransitionPlaying(true)); // only now does the portal hide
  }}
  onEnded={enterWorld}
  tabIndex={-1}
/>
```

The portal button stays at opacity 1 until `transitionPlaying` is true, then goes `visibility: hidden` so its two videos stop being painted. The portal videos are also `pause()`d once the transition shows, so there are fewer videos decoding at once. [code]

### The tap handler
[code]

```js
const handleTap = () => {
  if (enteringRef.current) return;
  enteringRef.current = true;
  if (!transitionReady) fetchAbortRef.current?.abort();
  setWarm(true);
  if (!mutedRef.current && !songOn) startSong(); // audio must start INSIDE the tap
  const v = transitionRef.current;
  if (reduceMotion || !v) { enterWorld(); return; }
  setPhase("transition");
  // no rewind here: it has never played, and seeking a video right as it
  // starts is another way to freeze its picture on iOS
  playTransition(v);
  watchStall(v);
  failsafeRef.current = setTimeout(enterWorld, TRANSITION_FAILSAFE_MS); // 9000
};

// if the in-memory copy won't play, fall back to the network copy once
const playTransition = (v) =>
  v.play().catch(() => {
    if (!v.src.startsWith("blob:")) return enterWorld();
    v.src = MEDIA.transition;
    v.play().catch(enterWorld);
  });
```

### Stall handling: three layers of defence
1. **Stall watcher** (clock stuck). Every 250ms:
   - if iOS paused it, resume it
   - if `currentTime` hasn't moved for 1.2s (`STALL_MS`), nudge it once (`currentTime += 0.001` and play)
   - if it's still stuck, go to the world rather than sit on a frozen frame

   [code]

```js
const watchStall = (first) => {
  let lastT = -1, lastMoveAt = performance.now(), kicks = 0;
  clearInterval(stallRef.current);
  stallRef.current = setInterval(() => {
    const v = recoveredRef.current || first;
    if (v.ended) return clearInterval(stallRef.current);
    const now = performance.now();
    if (v.paused) v.play().catch(() => {});
    if (v.currentTime !== lastT) { lastT = v.currentTime; lastMoveAt = now; }
    if (now - lastMoveAt < STALL_MS) return;
    if (kicks < 1) {
      kicks++; lastMoveAt = now;
      try { v.currentTime = v.currentTime + 0.001; } catch (e) {}
      v.play().catch(() => {});
    } else enterWorld();
  }, 250);
};
```

2. **Picture-freeze detector** (the clock runs but the picture is stuck). This is iPhone-specific, and the stall watcher can't see it because the clock keeps moving.
   - Every 300ms, draw the current frame to a hidden 24×24 canvas and compare it with the previous sample.
   - If it hasn't changed for 0.6s, swap in a **brand-new `<video>` element** (a new player) from the same source, at the same time position. Show it only once it's really drawing.
   - If that one freezes too, go to the world.

   [code]

```js
useEffect(() => {
  if (phase !== "transition") return;
  const cur = () => recoveredRef.current || transitionRef.current;
  const c = document.createElement("canvas");
  c.width = c.height = 24;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!cur() || !ctx) return;
  let prev = null, sameSince = 0;
  const iv = setInterval(() => {
    const v = cur();
    if (v.readyState < 2 || v.paused || v.ended) return;
    let px;
    try { ctx.drawImage(v, 0, 0, 24, 24); px = ctx.getImageData(0, 0, 24, 24).data; }
    catch (e) { return clearInterval(iv); }
    let diff = Infinity;
    if (prev) { diff = 0; for (let i = 0; i < px.length; i += 4) diff += Math.abs(px[i] - prev[i]) + Math.abs(px[i + 1] - prev[i + 1]); }
    prev = px;
    const now = performance.now();
    if (diff > 24) { sameSince = 0; return; }
    if (!sameSince) sameSince = now;
    if (now - sameSince < 600) return;
    if (!recoveredRef.current) { sameSince = 0; prev = null; recoverTransition(v); }
    else enterWorld();
  }, 300);
  return () => clearInterval(iv);
}, [phase]);

// A frozen transition gets a brand-new video element over it, from the same
// file, picking up where the frozen one is. The frozen one stays underneath
// until the new one is actually showing.
const recoverTransition = (v) => {
  const t = v.currentTime;
  const nv = document.createElement("video");
  nv.muted = true; nv.playsInline = true; nv.setAttribute("playsinline", "");
  nv.preload = "auto";
  nv.className = v.className; nv.style.cssText = v.style.cssText;
  nv.style.zIndex = "31"; nv.style.opacity = "0";
  nv.src = v.src;
  nv.addEventListener("loadedmetadata", () => { try { nv.currentTime = t; } catch (e) {} nv.play().catch(enterWorld); }, { once: true });
  nv.addEventListener("playing", () => afterFirstFrame(nv, () => { nv.style.opacity = "1"; v.pause(); v.style.visibility = "hidden"; }), { once: true });
  nv.addEventListener("ended", enterWorld);
  v.parentNode.insertBefore(nv, v.nextSibling);
  recoveredRef.current = nv;
  clearTimeout(failsafeRef.current);
  failsafeRef.current = setTimeout(enterWorld, TRANSITION_FAILSAFE_MS);
};
```

3. **9-second failsafe**: always reach the world, whatever happens. [code]

### The world appears behind the video only at the end
- The world's layers only start downloading **once the world phase begins**, not during the transition. Burnell's code comment: "on a slow connection, background downloads during the transition froze it". [code]
- Until the layers arrive, the video's last frame (the same picture) holds, blurred and dimmed, under the logo and bio. It fades when every layer's `onLoad` has fired, or after 6s.
- On phones the world stage is also `visibility: hidden` until the world phase, which keeps memory free during the transition. [notes]

### `?debug` on a real phone
`/?debug` shows an on-screen log of every video event (play, playing, waiting, stalled and so on, plus readyState and whether it's the blob copy). `/?debug&solo` tests the transition with the world never loading. This is how most of the iPhone bugs were diagnosed. **Build it into Diego's site from day one.** [code]

---

## 4. Things drawn over a playing video on real phones

- **The tiny transparent layer trick. Keep it.** [code] While the transition plays, an all-but-invisible full-screen div sits on top: `rgba(0,0,0,0.012)`.
  - With nothing on top, iPhone can hand a full-screen video to a direct display path that sometimes stops updating the picture: the clock runs on but the frame stays.
  - Anything layered over it keeps it on the normal path.
  - How we found it: the `?debug` log box, which sits over the video, made the freeze much rarer.

```jsx
{(phase === "transition" || (phase === "world" && transitionPlaying && !layersReady)) && (
  <div aria-hidden className="pointer-events-none fixed inset-0 z-[32]" style={{ background: "rgba(0,0,0,0.012)" }} />
)}
```

- **Visible overlays over the transition's start flashed on iPhone.** [commit `752e995` → removed in `6406c64`]
  - The gradient overlay we added to match the portal's shading made the top flash.
  - Rule: if the video needs to look different, **bake it into the video file** (with BT.709 tags, see §5). Don't draw over it.
- **An invisible video is never drawn on iOS**, so it never reports its first frame. Keep a waiting video at opacity 1 and hide it *underneath* something instead (z-order). Use `visibility: hidden` only once you're done with it, so it stops being painted. [code]
- **No canvas or WebGL effects over the video.** The only canvas in the intro is the offscreen 24×24 freeze sampler, never shown.
- **No Web Audio during the transition.** We wanted the logo's glow to pulse with the bass. Using the Web Audio API alongside the transition froze the video on iPhone. The fix was a **precomputed beat map**: a small `.bin` file, one byte per 1/30s of the song, read in sync with `audio.currentTime`, loaded only once in the world. [code: `BEAT_MAP = "/burnell-beautiful-beat.bin?v=8"`, 30fps; notes]
- **System prompts freeze the video.** The motion/tilt permission prompt (iOS asks for device-orientation permission) must not appear over the transition. We ask on the first touch **in the world**: [code]

```js
useEffect(() => {
  if (phase !== "world") return;
  const ask = () => enableTilt();
  window.addEventListener("touchend", ask, { once: true });
  window.addEventListener("click", ask, { once: true });
  return () => { window.removeEventListener("touchend", ask); window.removeEventListener("click", ask); };
}, [phase, enableTilt]);
```

- **Desktop (still a lesson for phones):** the portal's colour tint and glow were masked off the artist's face with a separate mask image. Anything decorative over a moving video costs frames, so keep it to static images and opacity. [notes]

---

## 5. Caching, encoding and deploy gotchas

**Hosting:** Burnell's site is on **Vercel**, not Cloudflare, so we never set Cloudflare cache headers there. `vercel.json` only has the build settings and an SPA rewrite (`/(.*) → /index.html`), and there's no custom cache config. [code] Some of your other LightStorm sites moved to Cloudflare Pages. For Diego on Cloudflare, assume edge and browser caches will hold old media, and use the same versioning rule below.

**Cache-busting re-encoded media: version the URL, don't rename the file.**
- Every video, song and poster URL carries a `?v=` key. There's a global `MEDIA_V = "?v=12"` for the mobile set, plus per-file keys like `?v=2` and `?v=5`. [code, commits `81ec0a1`, `0f007de`]
- **Bump it every time a file changes**, or phones (especially iOS, which caches video aggressively) keep playing the old one.
- Several "my fix didn't work" moments were really phones playing the cached old file. [notes]

```js
const MEDIA_V = "?v=12";
export const MOBILE_HOME_MEDIA = {
  portalIntro: `/burnell-portal-intro-mobile.mp4${MEDIA_V}`,
  portalIntroPoster: "/burnell-portal-loop-mobile.webp?v=2",   // = the loop's first frame
  portalLoop: `/burnell-portal-loop-mobile.mp4${MEDIA_V}`,
  portalLoopPoster: "/burnell-portal-loop-mobile.webp?v=2",
  transition: `/burnell-transition-mobile.mp4${MEDIA_V}`,
  song: `/burnell-beautiful.m4a${MEDIA_V}`,
};
```

**Encoding settings that worked** [notes; the BT.709 rule is from commit `2ff601c`]:
- **Always keep BT.709 colour tags** (`-colorspace bt709 -color_primaries bt709 -color_trc bt709`). Untagged = brighter on iPhone = a visible flash at every hand-off.
- **Phone transition:** 720×1280, 30fps, x264 crf 25, `keyint=30:min-keyint=16:scenecut=0`, VBV around 2000k, High profile, level 4.0.
- **Desktop transition:** 1080p, crf 22, keyint 30, VBV around 3500k.
- **Loops:** 2-pass at about 1000–1500k. **Use the same `-g` in both passes.**
- Also add `-movflags +faststart` (moov atom first) for anything that might play from the network. That's a general best practice, not something we specifically debugged.
- Any edit to a transition (shading, grade): apply it in ffmpeg on the original file, with the original settings. Don't export frames and re-encode from RGB.

**Vercel Hobby deploy limit** [notes]: about 100 deployments a day, and every push to a branch *and* to main counts. A run of "changes aren't live" turned out to be that limit. Check the Deployments page before debugging code.

**CRA build gotcha:** `url("/file")` in CSS fails the build (CRA tries to bundle it). Set those URLs from JavaScript instead (inline style or injected CSS). [notes]

---

## 6. Other phone-only bugs (intro + scroll world)

| Bug | Cause | Fix | Source |
|---|---|---|---|
| Black area showing below the last chapter on iPhone | rubber-band overscroll dragged the world up | `overscroll-behavior-y: none` on `html` and `body`, only in the world | [code] |
| Page scrolling during the portal or transition | | `document.documentElement.style.overflow = "hidden"` until the world phase; scroll-snap (`y proximity`, chapters only, not the descent) only in the world | [code] |
| Full-screen video or portal height jumping as Safari's toolbar shows or hides | | fixed video layers use `100lvh`; content and chapters use `100svh` | [code] |
| Scroll world stuttering on phones | `backdrop-filter`, `mix-blend-mode`, animated `filter: blur`/`drop-shadow` over the moving layers (the navbar blur too) | none of those over the world. Bake glows into images (the deer's antler glow became images). Hide finished elements with `visibility: hidden`, not just `opacity: 0` (the `.is-gone` class). One rAF loop writing `transform` directly, no React re-renders | [code, commit `42b2f81`, notes] |
| Scroll world glitchy and slow after adding effects to the deer | too many live effects on phones | removed animated filters and blends, baked the glow, one light mote per antler tip, hidden heads set to `visibility: hidden` | [commit `42b2f81`, notes] |
| Flower of Life graphic invisible on iPhone | iOS won't apply a CSS mask to an `<svg>` element | put the mask on a wrapper `<div>`; use `vector-effect: non-scaling-stroke` so thin lines don't vanish at small sizes | [code, notes] |
| Taps on the deer not registering on iPhone | iOS doesn't always send `pointerdown` for a tap on a scrolling page | listen for `touchstart` too, and hit-test with padding around the element | [code] |
| Inputs zooming the page when tapped (iOS) | font-size under 16px | inputs `text-base` (16px) on phones, `sm:text-sm` above | [code] |
| EPK photos missing in Safari | `loading="lazy"` images inside CSS multi-column layouts never load | no lazy loading in column layouts | [notes, code comment] |
| Landing shifted sideways at the swap (desktop) | mouse parallax was already active, with the cursor sitting over the right-hand button | ease the parallax in over the first 12% of the descent | [notes] |
| Portal top bar looking split from the menu | transparent bar over the portal, dark menu panel below | the bar gets the same solid background while the menu is open; no blur | [commit `f017611`] |
| Desktop stutter as the story text dimmed | moving layers + a dimming overlay | layers freeze once landed (no zoom or parallax), only the dim animates | [commit `0f007de`] |
| Logo intro flickering (desktop) | animated blur and drop-shadow | opacity and scale only | [commit `6595468`] |

---

## 7. Tried and did NOT work (don't repeat)

1. **"Priming" the transition** (play it briefly muted, then pause and rewind to warm it up). This made iOS freeze its picture partway through later. Load only (`load()` on the blob). Priming is fine for the *loop*, never the transition. [code comment]
2. **Seeking or rewinding the transition at tap time.** Another way to freeze it on iOS. [code comment]
3. **Waiting only for `requestVideoFrameCallback`.** iOS doesn't always fire it. Race it against `timeupdate` and a 150ms timeout. [code comment]
4. **Uncovering on the `playing` event.** That fires before a frame is drawn, so you get a flash. Use `afterFirstFrame`. [code]
5. **Hiding the waiting video with `opacity: 0`.** iOS never draws it, so it never reports a first frame and the hand-off hangs. [code comment]
6. **Relying on `preload="auto"` on iOS.** It's ignored. Fetch the whole file as a blob. [code comment]
7. **A CSS gradient overlay over the transition's first moment.** It flashed on iPhone. [commit `6406c64`]
8. **A re-encoded colour grade without BT.709 tags.** Brighter on iPhone, still a flash. [commit `2ff601c`]
9. **The intro's poster being its own first frame,** or any visible still before the intro. It jumps. [commits `c4dc9c9`, `7d19acd`]
10. **Fading the portal's shading together with the logo** (0.3s) before the video had drawn. The bright sky flashed through. [commit `46e335d`]
11. **Web Audio for beat-reactive effects during the transition.** It froze the video. Use a precomputed beat map. [notes]
12. **Loading the world's layers during the transition.** It starved the video on slow connections. [code comment]
13. **The tilt permission prompt during the transition.** It froze the video. Ask on the first touch in the world. [code comment]
14. **Backdrop blur, blend modes or animated filters over the moving world,** including the navbar. Stutter. [notes]
15. **An overlaid cutout of the artist on top of a loop that already contains him** (desktop). It showed double. [notes]

---

## 8. Checklist for Diego's build

- [ ] Media continuity: intro end = loop start = transition start; transition end = world landing composite.
- [ ] Both posters = the loop's first frame; videos black until the first real frame (`afterFirstFrame`), 0.6s fade, 3s fallback.
- [ ] All portal and transition videos `muted playsInline`, no `controls`.
- [ ] Transition: `preload="none"` on the element, a blob fetch after the portal plays (800ms / 3.5s), `load()` only, no priming, no seek at tap.
- [ ] Transition sits at opacity 1 *under* the portal; the portal hides only after the transition's first real frame.
- [ ] Stall watcher (250ms, 1.2s, one kick), freeze detector (24×24 canvas, 0.6s, fresh `<video>`), 9s failsafe, blob → network fallback.
- [ ] The `rgba(0,0,0,0.012)` layer over the playing transition.
- [ ] Song and audio started inside the tap; no Web Audio; beat map if anything pulses.
- [ ] World layers load only in the world phase; the last frame holds blurred until layers load (6s fallback).
- [ ] Tilt permission asked on the first touch in the world.
- [ ] Every encode tagged BT.709; edits applied to the original file in ffmpeg.
- [ ] `?v=` on every media URL, bumped on every change.
- [ ] `overflow: hidden` until the world; `overscroll-behavior-y: none` and proximity snap in the world; `100lvh` for fixed video layers.
- [ ] No backdrop-filter, blend modes or animated filters over moving layers; `visibility: hidden` for finished elements.
- [ ] `?debug` on-screen video log from day one; test on a real iPhone (with Low Power Mode on and off) and a real Android phone.
