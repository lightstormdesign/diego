# Master build prompt: Diego Yirath website

You are building the full website for **Diego Yirath** (musician, Fort Worth TX), a LightStorm Design client. The repository is **`lightstormdesign/diego`**. Everything you need is in this folder. Read this whole file before writing code, then work through it in order. Keep Trevor (the designer) posted with screenshots at each milestone.

---

## 0. Ground rules

1. **Three reference repos. Read them, never edit them:**
   - **`lightstormdesign/Soleil-Website-`**: **the template for the whole site.** Page architecture, components, data files, admin/editor, Cloudflare worker, `wrangler.jsonc`, `SCROLL_WORLD_PLAYBOOK.md`, `MAPPING_KEY.md`. Diego's site is a re-theme of Soleil's, the way Soleil's was a re-theme of Sierra's.
   - **`lightstormdesign/burnellwebsite`**: **the parallax world engine.** Copy how its world works (`WorldHome.jsx` for phones, `DesktopWorld.jsx` for desktop, `docs/SCROLL_WORLD_PLAYBOOK.md`). Its world already holds up well on Android, so follow its patterns exactly.
   - **`lightstormdesign/sierra-marin-website`**: **the desktop scroll-scrub of the transition video.** Copy `frontend/src/components/site/CinematicExperience.jsx` → `DesktopExperience` (a tall section with a sticky viewport, scroll progress `p` driving `currentTime` through a rAF ease, the video fetched once into a blob URL so seeking is instant). Sierra's mobile tap-to-enter (`MobilePortal.jsx`) is the model for phones.
2. **The prototype in `prototype/` is the approved behaviour.** Open `prototype/index.html` with a local server (`python3 -m http.server`) and study it. Every timing, glow, dissolve, reveal and parallax value below comes from it and was tuned by Trevor. Match it. When in doubt, the prototype wins over your taste.
3. **Use every answer in the intake** (`brand/diego-intake.md`). Section 9 lists where each one goes. Map fields with `brand/MAPPING_KEY.md`, like the earlier builds.
4. **Diego explicitly does not want it to feel like "AI generated trash" or a sales pitch.** Keep everything hand-made in feel: painterly, soft, restrained motion, no neon, no glossy UI, no generic stock-AI imagery. Anything you draw in code should look painted or hand-drawn, not vector-clean.
5. **Read Soleil's `SCROLL_WORLD_PLAYBOOK.md` and Burnell's `docs/SCROLL_WORLD_PLAYBOOK.md` in full before building Home.** Every iOS/Android safeguard, loading order, performance rule and continuity rule in them applies here.

---

## 1. What's in this folder

| Path | What |
|---|---|
| `prototype/` | Working prototype of the whole Home intro: portal, dissolve, flight, painted reveal, layered world, drift up, hero text. **Reference implementation.** |
| `assets/video/diego-transition.mp4` / `.webm` | Transition flight video, 1920×1080, 24fps, 7.04s, no audio. For phones (played after a tap). |
| `assets/video/diego-transition-scrub.mp4` | **The same video encoded all-intra** (every frame a keyframe, bt709), for desktop scroll-scrubbing. Sierra's transition is encoded the same way. Fetch it into a blob like Sierra's. |
| `assets/video/diego-portal-loop.mp4` / `.webm` | Portal background loop (night jungle, North Star, mist), 1920×1080, seamless. |
| `assets/video/transition-first-frame.png`, `transition-last-frame.png` | First and last frames of the transition (for posters, color matching, phone framing). |
| `assets/portal/diego-portal-cutout.png` | Diego from behind, guitar raised to the star: the **final** cutout, 1920×1080 transparent, placed exactly where he stands in the portal. Use only this one. |
| `assets/world/layers-webp/00_sky … 09_frame.webp` | **The painted world**, 10 parallax layers, 1920 wide, already graded, aligned and padded. Use these on the site. |
| `assets/world/layers-png/` | The same layers as lossless PNG masters. |
| `assets/world/diego-world-landing-frame.jpg` | The painted landing frame (16:9). This is what the reveal paints in, and it equals the layer stack at the landing camera position (without the jaguar). |
| `assets/world/diego-world-master.png` | The full approved composite (tall). |
| `assets/world/world-map.json` | Layer order and depths, camera positions, star position, and every living element (positions, masks, effects). |
| `assets/world/masks/` | Masks for the waterfall, stream, lake and mushroom glows. |
| `assets/world/build.py`, `comp.py` | Scripts that built the layers and render any camera position, for checking. |
| `assets/world/Parallax check frames.jpg` | The world at its 5 key camera positions. |
| `assets/world/source-layers/` | Raw generated layers before grading (backup only). |
| `assets/photos/` | All of Diego's intake photos (Hero 1–5, About 1–9). |
| `brand/diego-intake.md` | His full intake answers. |
| `brand/MAPPING_KEY.md` | Intake → template field mapping. |

Keep the masters (videos, PNGs, raw layers, photos) on a `source-archive` branch like Soleil's, and only the web files on `main`.

---

## 2. Home: the full experience, in order

### 2.1 Portal
- Background: `diego-portal-loop` (muted, playsinline, loop, poster = first frame).
- Diego's cutout on top, exactly as in the prototype.
- The North Star is at **x 0.5006, y 0.0829** of the 16:9 frame in the loop, the transition's first and last frames, and the painted landing frame. That alignment is locked. Never re-crop or re-position any of these media.
- **Desktop:** no button. A soft prompt, "Scroll to follow the North Star" (or similar, same script font as the hero), with a small scroll indicator. **Scrolling scrubs everything, Sierra's way** (see 2.2).
- **Phones and tablets (touch):** a **"Follow the North Star"** button (same style as the prototype's pill button, centered near the bottom). **Tap to enter**, which plays the transition. Do not scrub on touch devices.

### 2.2 Dissolve + flight (one timeline, two drivers)
The prototype runs this from a tap. Build it as **one function of a virtual time `t` (seconds)**:
- **Phones:** `t` = real time since the tap (the video plays normally).
- **Desktop:** `t` = scroll progress through a pinned section (Sierra's `DesktopExperience`: tall section with a sticky 100svh viewport, `p` 0..1, rAF easing toward the target). Map `p` to `t` over **0 → 8.6s**. The video's `currentTime = min(t, 7.04)`, and everything else reads `t`, so it is fully reversible when scrolling back up.

What happens on `t` (values from the prototype's Tune panel, already set to the approved defaults):
- **t = 0:** the flight video starts (prototype: a 0.25s crossfade from the portal loop to the flight, then the loop pauses). Diego dissolves **at the same moment as the camera starts moving forward**.
- **Dissolve:** Diego's whole body fades out over **0.8s** (smooth, no grainy breakup). **109** small, crisp, star-colored specks (warm white `#fff0dc` to `#fff8f2`, 2.2–4.4px, gentle twinkle: brightness 0.82 ± 0.18) appear over his body, born at random over the first 0.72s. Each drifts into the North Star over **1.5s** (`mix(src, star, u^1.35)` plus a small sideways jitter `sin(πu)`), staying visible until it reaches the star and fading only in the last 10% of its path. This is modelled on Jenn Rock's site, recolored to the star.
- **Star flare:** the star swells as the specks arrive, building from `t = 0.9` to a peak at **`t = 2.22`**, then fading out by `t ≈ 2.62`, **before the jungle leaves first cross the star in the video at ~2.7s**. At its peak the glow is about **twice the star's normal size**: a soft round glow, not a flat disc, no rays. The exact shader is in the prototype's `revealFS` (`g = glow * sqrt(...)`, absorbGlow 1.0).
- **Painted reveal:** starts at **`t = 4.4`** (as the clearing opens) and lasts **4.0s**. It spreads outward from the North Star with: a log-spiral swirl edge (6 arms, swirl 0.15, twist 4), a brush-rough edge (0.08, scaled up as it grows), a soft feathered fade instead of a hard line, opacity rising from 0.3 to 1 as it grows, faint kaleidoscopic fractal light riding the edge (0.4), a faint rim (0.3), and a small star flare as it begins (0.25). Port the prototype's WebGL shader as is. The reveal paints in `diego-world-landing-frame.jpg`, with a water-only shimmer (no sky motion).
- **The reveal must use the new composite** (the landing frame), so the world that follows is pixel-identical.

### 2.3 Swap to the layered world
- When the reveal completes (`t ≥ 8.6`), the layered world takes over. The landing frame and the stack at the landing camera are the same picture (measured), so the swap is invisible. Follow Soleil's/Burnell's loading order: **load the world layers only after the transition is under way or done, count `onLoad`s, hold the last frame until they're ready (max 6s), then fade.**
- Hold on the landing frame for **1.0s**.

### 2.4 Drift up to the North Star + hero content
- The camera then **drifts up on its own over 3.6s** (cosine ease) from the landing position to the hero position (see section 3), toward the star and the clouds. **The hero content fades in during the drift:**
  1. **The symbol:** the North Star mark from the prototype (8-point star in a circle), **redesigned bigger, more stylized and glowing**, drawn in the same spirit as the clouds: spiral and sacred-geometry linework (compass-rose lines, a hint of spiral), warm starlight gold `#f3d28b` to warm white, with a soft breathing glow. Pre-render the glow (see the playbooks: never animate `filter` or blur). **Diego has no logo file. This symbol is his mark for now**, and it is also the favicon.
  2. **A one-line summary of his music** under it, in the reading serif. Draft from his intake, e.g. *"Peaceful, fiery, introspective, healing, expansive."*
  3. **The quote, smaller, in an elegant script**, set like a quote: *"We are the light of the world, always enough, always loved."*
  4. **A short intro paragraph about his music** (2–3 sentences, his voice, from the intake). Draft, for Trevor to polish: *"Diego writes deep, honest songs born from guitar, dance and healing, music for anyone ready to hear their own inner compass. His first release, Follow the North Star, is on its way."* (He has no released music yet, so don't claim streams or releases.)
  5. **"Follow the North Star"** in a **big, glowing, beautiful script**, placed in the **top right, above the clearing in the trees**. It is the title of his focus song, so treat it like a title.
  6. **"Scroll to explore"** with an animated scroll indicator (the prototype's falling line, or the skate idea in section 7).
- **No artist name in the hero.** His name lives in the **header** (top bar, wordmark: "Diego Yirath" in the display font, small and refined).
- Prototype layout for reference: the mark, lines and paragraph sit centered under the star. Put "Follow the North Star" top right as above. Show Trevor screenshots on desktop and phone and adjust.

### 2.5 The scroll world (Burnell's engine)
- **Scrolling descends** from the hero position, down past the lake and the waterfall, into the forest floor. Use Burnell's engine exactly: a fixed `world-scroller` (`overflow-y:auto; overscroll-behavior:none`), `<html>` overflow hidden on Home, one rAF loop with direct style writes (transform/opacity only), easing `ys += (target − ys)(1 − e^(−dt·5))`, an enter-lock for the wheel after landing (0.9s), keyboard focus on the scroller, and **no snap points during the descent**.
- Layer depths and the camera formula are in `world-map.json` (section 3).
- **The jaguar** belongs to the shore (same depth, render it inside the shore layer's element as a sprite, per Soleil's playbook §9). Hidden on the landing frame. While descending (camera 470 → 620), it **steps out of the shadows**: opacity and brightness 0.3 → 1, sliding ~14 canvas px in from the right. Use a pre-darkened copy crossfade instead of a CSS brightness filter (playbook rule).
- **The About section comes in after scrolling the parallax a bit, just like Burnell's world**: his story chapters fade in over the dark lower part of the world (the bottom of every layer fades into near-black `#07090c`, ready for text). Snap points only after the descent, per the playbooks.
- **Mouse parallax on desktop and phone tilt** (`useTilt.js`), like Burnell's, with `OVERSCAN` so edges never show.

### 2.6 Living world (code animations)
All positions and masks are in `world-map.json` → `living_elements` and `assets/world/masks/`. Few and slow: **the world should feel alive, not busy.** Each element must move with its layer (render it inside that layer's element).
- **Waterfall** (mountains layer): water flowing down inside the waterfall mask (a scrolling painted streak texture, canvas or WebGL), plus soft mist rising at its base.
- **Stream** (clearing layer): slow flowing shimmer along the stream mask, small sparkles at the little cascades.
- **Lake** (lake layer): gentle horizontal shimmer on the reflections, subtle (the approved strength in the reveal shader is a 0.001-uv sine). The star's gold reflection path glints softly.
- **Mushrooms glowing:** the purple ones at the lake (shore layer), the gold-pink cluster in the clearing, and the reishi on the trunk, each with a slow breathing glow at its own phase. Pre-render two glow images and crossfade them (no animated filters).
- **Fireflies:** soft gold dots drifting low in the jungle, at the shore, clearing and trunk depths. Burnell's `Fireflies.jsx` is the base.
- **Moths:** a few dark fluttering silhouettes near the glowing mushrooms.
- **Birds:** small dark silhouettes crossing the far sky rarely (every 15–20s).
- **Falling leaves:** one or two leaves drifting through the foreground now and then.
- **Mist:** soft, uneven wisps drifting between the mountains, lake and clearing, never symmetrical. Burnell's `StardustMist.jsx` is a reference.
- **Clouds:** the cloud layer drifts sideways very slowly. Clouds are **solid**: no see-through, no stars inside them.
- **Stars:** gentle twinkle on a few sky stars, plus an occasional shooting star (Soleil's `nightSky.js`).
- Everything stops for `prefers-reduced-motion`, and anything offscreen stops running (playbook performance rules).

---

## 3. World data (from `world-map.json`)

- Layers, back to front, with depth: `sky .45 · clouds .55 · mountains .75 · lake .9 · shore 1.0 · jaguar 1.0 (sprite in shore) · clearing 1.15 · trunk 1.3 · foreground 1.5 · frame 1.7`.
- Camera units are **1024-wide canvas px** (multiply by `stageWidth / 1024`). Landing `C0 = 415.25`, hero `180`, bottom `950`. Window height = 576 units on 16:9.
- Layer offset: `offsetY = (C0 + (cam − C0) × depth) × stageWidth/1024`, then `translateY(−offsetY)`. At `cam = C0` every layer lines up into the landing frame.
- The layers have been checked at all five key positions for gaps, doubled content and seams (`Parallax check frames.jpg`). If you change depths or the camera range, re-run `comp.py` at the extremes and check again.
- Desktop framing: the stage is 16:9, cover-fit to the screen.

---

## 4. Phones and tablets (optimize properly)

- **Tap to enter** (no scrubbing), with the transition preloaded as a blob, per both playbooks.
- **Framing on portrait phones:** the transition and the reveal are 16:9, so they play **cover-fit, centered on the North Star** (x 0.5006). When the reveal finishes, make **one smooth pull-back** (a single eased transform over ~1.6s, not a per-frame zoom) from that cropped view to the **full-width portrait world**. The world canvas is portrait (1024 × ~2256 units with padding), so on phones it shows the whole width: the waterfall, the lake and the jaguar all fit. Then the same descent and content apply.
- Use `100svh` / `100lvh` exactly as the playbooks describe, `muted playsinline`, posters, WebM + MP4, and an `rgba(0,0,0,0.012)` layer over playing video.
- A proper 9:16 transition video may be made later. Structure the code so a `diego-transition-mobile.mp4` can drop in.

### Android guardrails (people with Android have told Trevor his sites glitch)
Burnell's world already holds up well on Android, so mirror its patterns. In addition:
- Test in Chrome **and** Samsung Internet. Trevor tests with the Android Studio emulator (Pixel 8 and Pixel Tablet) and BrowserStack (real Samsung devices).
- **Video:** H.264 Main/High profile, yuv420p, faststart, 1080p max, with WebM/VP9 fallbacks. Never assume autoplay; always have a poster and a tap fallback. Trigger the video-to-world swap on the `ended` event **and** a time fallback.
- **Viewport:** use `svh`/`lvh`/`dvh` with `vh` fallbacks. Android's collapsing toolbar resizes the viewport, so keep the world inside the fixed scroller (as Burnell's does) so the toolbar never collapses mid-scroll.
- **Memory:** load world layers after the transition (playbook order), keep layer images ≤ 1920 wide on desktop and serve smaller (e.g. 1080 wide) versions to phones via `srcset`/media queries, and decode images before revealing them (`img.decode()`).
- **Animation:** transform and opacity only. No animated `filter`, `blur`, `backdrop-filter` or `drop-shadow`. Limit `will-change` to the few layers that move. Cap canvas DPR at 2.
- **WebGL:** check `getContext` and fall back gracefully (crossfade the landing frame instead of the shader reveal) if WebGL is missing or the context is lost (`webglcontextlost`). Use `premultipliedAlpha:false` and `mediump` precision where possible.
- **Touch:** passive listeners, `touch-action` set on the scroller, fixed visual layers `pointer-events:none`.
- **Fonts:** `font-display: swap` and a fallback stack so text never flashes invisible.

---

## 5. The rest of the site: Soleil's template, Diego's content

**Build every page the way Soleil's is built, with the same architecture, components, admin/editor and worker**, re-themed to Diego. Pages:
- **Home:** sections 2–4 above, then the About chapters within the world (like Burnell's) or linking to the full About page, as the template does.
- **About:** his story in a 5-section narrative arc (Sierra's structure, as the mapping key says), drafted from his intake answers. Trevor will rewrite the story himself, so draft clean, warm placeholder copy in Diego's voice and flag it as a draft. **Close with a call to action that fits where he is right now:** he has no music out yet and is building his community, so invite people into the **FAMS text list** (unreleased songs, behind-the-scenes, inspiration, perks) and the **Artful Mastermind**.
- **Music:** no releases yet. Feature *Follow The North Star* as "coming soon", with the FAMS signup to hear it first, and his YouTube (`https://youtube.com/@diegoyirath`). Mention *"Musiquita"* by CYMA, Loli Cósmica and Cuervo Cuervo as the song that represents where he is (from the intake), with a link. Use Soleil's music page structure so releases drop in later.
- **Tour:** Bandsintown `diegoyirath`. His live history: about 15 performances, open mics in partnership with Ascension Studios DFW (check the spelling with Trevor: the intake says "Asencion").
- **EPK:** Soleil's EPK structure: bio, photos, booking (`diegoyirath@gmail.com`), socials, and live history. Keep it honest: don't spotlight small numbers (his views are 500–800).
- **Community:** his FAMS list and community links.
- **Artful Mastermind (replaces Soleil's Shop page):** his offer page. He runs the **Artful Mastermind** cohort on Skool (`https://www.skool.com/artful-mastermind-3129/about`) and calls the bigger vision a **creative alliance** where artists of all kinds come together to "co-create heaven on earth". Build the page from his intake: who it's for (artists who feel stuck and disconnected and know they need to emerge their artist), what they get (support, community, guidance, collaboration, immersive creative experiences), his story as proof (he unblocked his own creativity), and a clear join CTA to the Skool link. Write it in his voice, and **no sales-pitch tone** (he said so). He also wants to bridge his music with guiding others through healing with plant and fungi medicine. **Keep that part careful and general** (integration, guidance, community), with no claims, no substances depicted or offered, and a note for Trevor to confirm the wording with Diego, since the legality of plant medicine varies. Draft this page, then flag it for Trevor's review.
- **Contact, Connect, Privacy, Admin/editor:** as in Soleil's template.
- **Fill everything from the intake**, mapped with `MAPPING_KEY.md`: Instagram `https://www.instagram.com/diegoyirath`, Facebook `https://www.facebook.com/share/1ASRR9dYvs/`, YouTube, Skool, Bandsintown `diegoyirath`, location Fort Worth, Texas, booking `Diego Yirath / diegoyirath@gmail.com`. His current site (`artfulmastermind.com`) is reference only.

### Code-generated world (like Soleil's `DesertSunset.jsx`)
Soleil's site has a scene drawn entirely in code (`DesertSunset.jsx`: her desert at sunset, layered, transform/opacity only, used behind her Music and Album pages). That was her original homepage, and Trevor loves it. **Build Diego his own: `WaterfallWorld.jsx`**, built on his brand:
- **Brighter than the night world**, with **waterfall vibes**: his own words are *"a world full of abstract color where jungles, oceans, mountain scapes come together to form one land… warm but refreshing, like standing inside a waterfall after a long journey… dreamy, ecstatic, peaceful."*
- **Bring in everything the night world doesn't use yet:** dawn or early-morning light, **the ocean** meeting the jungle and mountains as one land, a tall waterfall with mist and light, **the colibri (hummingbird)**, **dragonflies**, a **hawk** circling high, the **bear** as a quiet silhouette on a far ridge, a subtle **Om**, his **mushrooms and sprouts** (🌱🍄), sacred-geometry light in the mist (matching the cloud spirals), and his colors: blues, purples, **gold, white, pink**, smoky tones. Earthy plus astral (his design style).
- Same technique as `DesertSunset.jsx`: drawn once, only moved or faded, scroll moods (for example, sunrise over the falls as the page scrolls), parallax depths, still for reduced motion, and the middle kept open for words.
- Use it where Soleil uses DesertSunset (Music page, plus the album page when he has one), and anywhere else a page needs a backdrop.
- It should look painted and hand-made, not vector-flat.

### Navigation icons
Soleil's menu items have flower icons. **Replace them with Diego's own symbols**, as small hand-drawn line icons in starlight gold. Suggested mapping (refine as needed): Home = North Star, About = colibri, Music = dragonfly, Tour = hawk, EPK = bear, Community = Om, Artful Mastermind = jaguar, Contact = mushroom.

### Skateboarding (his "huge theme")
He asked for skate elements, but it **doesn't belong in the painted world**. Put it in the human parts of the site, and **give Trevor 4–6 concrete ideas with small mockups before building them**. Starting points:
- The **scroll indicator** as a tiny skateboard rolling along the progress line (Soleil's/Burnell's `WorldProgress.jsx`).
- About-section photos framed like **skate stickers** or a deck-griptape texture border.
- A small **ollie/kickflip micro-interaction** on hover for the CTA buttons.
- A **skate clip or photo strip** in his story ("the mystic who also skates").
- Future merch: **skate decks with his art**.

---

## 6. Design system (from the new homepage)

- **Palette** (sample and refine from `diego-world-landing-frame.jpg`): midnight indigo `#0b1026`, deep night `#05070d`, aurora violet `#8a6ad8`, aurora teal `#5fd1c8`, smoky blue-grey `#6f7ea3`, starlight gold `#f3d28b`, warm white `#f6efe3`, dusty rose `#d9a0b8`, moss `#3f5a3a`. Then branch out into the rest of his brand (brighter gold, white and pink) on the inner pages and in `WaterfallWorld`. Keep Soleil's `--sm-*` variable names with new values, as Soleil did.
- **Fonts:** he likes *"classy/old school fonts with an ethereal element"*. Pair a refined old-style display serif for headings, Cormorant Garamond for reading text, a clean UI sans, and **one elegant, beautiful script** for "Follow the North Star" and the quote (something like Pinyon Script or Great Vibes, chosen for real elegance, not costume). Show Trevor the pairing.
- **Motif:** replace Soleil's chakana / Sierra's Flower of Life in `SacredGeometryField.jsx` with **Diego's North Star compass mark** and spiral geometry from the clouds.
- Film grain, cursor FX and the rest of the template's atmosphere should be retuned to the night/aurora palette.

---

## 7. Intake coverage checklist

Go through `brand/diego-intake.md` question by question, and in your final report list where each answer ended up on the site: story, why he makes music, lasting message, 3–5 words, chosen song + why, "music as a place", emotions, symbols (Om, esoteric symbols, spirit animals: colibri, jaguar/panther, dragonfly, bear, hawk; skateboarding; emojis 🍄🌱🤎👾👨🏽‍🎨🎨🌞🌝🦅🐆🦶🎵🎶🧘❤️‍🔥; plant and fungi medicine), colors, fonts and design styles, audience + season of life, website purpose + 12-month goals, release platform note (he asked about decentralized platforms; note it for Trevor), focus songs, FAMS perks, Skool, performances, views, proudest accomplishment, socials, the Crystal Lake / North Star world, what he hopes visitors feel ("they are not crazy for wanting to be an artist… it is indeed of God that they are to emerge their artist"), and what he does **not** want (a sales pitch, AI-generated trash, uninteresting).

Photos: Hero 1 is the portal pose (used via the cutout). Hero 2–5 and About 1–9 map to About, EPK and Music as the mapping key describes (About photos in his submission order, unless the story reads better another way; confirm with Trevor).

---

## 8. Process

1. Scaffold from Soleil's template into `lightstormdesign/diego` (React + Tailwind + Framer Motion, craco, Cloudflare worker + `wrangler.jsonc`), renamed and re-themed. Put the masters on `source-archive`.
2. Build Home first: portal → desktop scrub / phone tap → dissolve → flight → reveal → world → drift + hero → descent → About. Match the prototype side by side. Send Trevor screenshots and a short screen recording.
3. Living-world animations.
4. Inner pages, `WaterfallWorld`, nav icons, skate ideas (ideas first).
5. Test with the playbooks' toolkit (headless Chromium + Playwright, real touch drags, frame timing) on desktop, iPhone sizes and Android sizes. Fix anything over 25ms frames on the descent.
6. `CI=true` build must pass (Cloudflare builds fail on lint warnings).
7. Final report: what's done, the intake coverage list, open questions for Trevor (skate idea picks, About story, Artful Mastermind wording, plant-medicine wording, Ascension Studios spelling, logo file if Diego has one).

---

## 9. Deploy: give Trevor Cloudflare instructions

Trevor deploys client sites on **Cloudflare** (he does not host them; the code is Diego's once complete). When the build is done, give Trevor step-by-step instructions to launch it, matching Soleil's setup:
- Cloudflare dashboard → Workers & Pages → Create → Import a repository → `lightstormdesign/diego`.
- Build command `npm run build`, deploy command `npx wrangler deploy`, root directory `/`.
- Any environment variables or secrets the worker needs (forms, admin/editor auth), with what each is for.
- How to add Diego's custom domain when he has one.
- How to confirm a deploy actually went live (check the commit's check runs, per Soleil's playbook §11).
- Note that Trevor normally collects the final payment before launch.
