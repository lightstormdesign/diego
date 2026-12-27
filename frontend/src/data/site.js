// The words, dates, links and photos Diego can change himself live in
// src/content/*.json (edited at /edit, the site editor: src/admin); this file
// reads them and exports the names the pages use.
//
// Every value comes from Diego Yirath's LightStorm Artist Discovery Form
// (submitted 12/6/2026) unless flagged otherwise, mapped with MAPPING_KEY.md.
import home from "../content/home.json";
import story from "../content/story.json";
import tour from "../content/tour.json";
import music from "../content/music.json";
import epk from "../content/epk.json";
import links from "../content/links.json";
import mastermind from "../content/mastermind.json";
import worldLayers from "./worldLayers.json";

// Intake §1: Artist Name, Location, Primary Booking Contact
export const ARTIST_NAME = "Diego Yirath";
export const SITE_LOCATION = links.location;
export const BOOKING_EMAIL = links.bookingEmail;
export const SITE_CONTACT = { email: links.contactEmail };

// Top-level navigation: Soleil's template, with Shop replaced by the
// Artful Mastermind (Diego's offer) and no Album page until he has one.
// `icon` names his hand-drawn symbol for each item (NavIcons.jsx).
export const NAV_LINKS = [
  { label: "Home", to: "/", icon: "star" },
  { label: "About", to: "/about", icon: "colibri" },
  { label: "Music", to: "/music", icon: "dragonfly" },
  { label: "Tour", to: "/tour", icon: "hawk" },
  { label: "Community", to: "/community", icon: "om" },
  { label: "Artful Mastermind", to: "/artful-mastermind", icon: "jaguar" },
  { label: "EPK", to: "/epk", icon: "bear" },
  { label: "Contact", to: "/contact", icon: "mushroom" },
];

// ---- Home hero (content/home.json) ----
// His 3–5 words (intake): "Peaceful, fiery, introspective, healing, and expansive."
export const HERO_SUMMARY = home.summary;
// His lasting message (intake), set as a quote.
export const HERO_QUOTE = home.quote;
// DRAFT intro for Trevor to polish (no released music yet: no streams claimed)
export const HERO_INTRO = home.intro;
// His focus song's title (intake: the ONE song that represents his world)
export const HERO_TITLE = home.title;
export const PORTAL_PROMPT_DESKTOP = home.portalPromptDesktop;
export const PORTAL_PROMPT_PHONE = home.portalPromptPhone;

export const SOCIALS = links.socials;
export const MASTERMIND = { ...links.mastermind, ...mastermind };

// ---- The FAMS: his text/email list ----
// Intake: Laylo "Not sure yet". Until he decides, every signup goes to the
// site's own list (worker/forms.js), and failing that, a pre-filled email.
// When a Laylo drop exists, set LAYLO_URL and every CTA switches over.
export const LAYLO_URL = null;
export const LIST_NAME = links.listName;
// Intake: "unreleased songs, bts content, inspirational texts, exclusive
// discounts and perks to live events"
export const LIST_INCENTIVE = links.listIncentive;

// Cloudflare Turnstile's public site key, once it's created (the secret goes
// in the worker as TURNSTILE_SECRET).
export const TURNSTILE_SITE_KEY = null;
// A Formspree form ID, if Trevor prefers Formspree to the worker's Resend
// sender. Null: the forms send through the worker, then fall back to email.
export const FORMSPREE_FORM_ID = null;

export const SIGNUP_URL =
  LAYLO_URL ||
  `mailto:${SITE_CONTACT.email}?subject=${encodeURIComponent("Add me to the FAMS")}&body=${encodeURIComponent(
    "Hi Diego! Please add me to the FAMS for unreleased songs, behind-the-scenes and events.\n\nName:\nCity:\nPhone (for texts, optional):"
  )}`;

// ---- EPK ----
export const BIO = epk.bio;
// Intake §8 stats are small (500–800 views, ~15 shows): not spotlighted as
// big numbers (brief). The live history is told in words instead.
export const EPK_STATS = epk.stats;
export const EPK_BANNER_TEXT = epk.bannerText;
export const PERFORMANCES = epk.performances;
export const BOOKING_STATUS = epk.bookingStatus;
export const BOOKING_COPY = epk.bookingCopy;
export const EPK_PHOTOS = epk.photos;
export const PRESS_QUOTES = epk.pressQuotes;
export const TECH_RIDER = { ...epk.techRider, inputs: epk.techRider.inputs.map((r, i) => ({ ch: i + 1, ...r })) };

// ---- Tour ----
// Bandsintown (intake): "diegoyirath". The widget pulls his dates on its own.
export const BANDSINTOWN_ARTIST = tour.bandsintownArtist;
export const BANDSINTOWN_URL = tour.bandsintownUrl || null;
export const TOUR_DATES = tour.dates;
export const TOUR_INTRO_LINE_1 = tour.introLine1;
export const TOUR_INTRO_LINE_2 = tour.introLine2;
export const LIVE_HISTORY = tour.liveHistory;

// ---- Music ----
export const FOCUS_SONG = music.focusSong;
export const ONE_SONG = music.oneSong;
export const YOUTUBE_URL = music.youtubeUrl;
export const MUSIC_VIDEOS = music.musicVideos;
export const MUSIC_PLATFORM_LINKS = music.platformLinks;

export const TRACKING_PIXEL_IDS = {
  metaPixelId: null,
  googleAnalyticsId: null,
};

// ---- The Home world (DiegoWorld.jsx) ----
// Everything below is from assets/world/world-map.json (Trevor's), plus the
// crop of each layer made by tools/build_web_assets.py (worldLayers.json).
// Camera units are 1024-wide canvas px; layer files are 1920 wide
// (base_scale 1.875). offsetY = (C0 + (cam − C0) × depth) × stageW/1024.
export const WORLD = {
  base: 1024,
  scale: 1920 / 1024,
  canvasH: worldLayers.canvas.height / (1920 / 1024), // 2256 units
  landing: 415.25, // C0: every layer lines up into the landing frame
  bottom: 950,
  window: 576, // units visible on 16:9
  star: [0.5006, 0.0829], // locked across the loop, the transition and the landing frame
  layers: worldLayers.layers.map((L) => ({
    ...L,
    src: `/diego-world-${L.key}.webp`,
    srcPhone: `/diego-world-${L.key}-m.webp`,
  })),
  // Phones (MOBILE_ADDENDUM.md §5): a 9:16 stage showing a 780-unit-wide
  // window of the canvas from x 123 (centred on the star), 1387 units tall.
  // At cam 125 every layer lines up into diego-world-landing-frame-mobile
  // (checked against the layer masters: 1.1/255 mean difference). Bottom 865
  // (the dark floor, no gaps).
  phone: { star: [0.5, 0.2435], windowW: 780, left: 123, landing: 125, bottom: 865 },
  // the jaguar, smaller than painted (0.66), standing on the same spot: its
  // feet stay on the rock line and it stays centred where it was painted
  jaguar: (() => {
    const s = worldLayers.sprites.jaguar, k = 0.66;
    const w = Math.round(s.w * k), h = Math.round(s.h * k);
    return { ...s, x: s.x + Math.round((s.w - w) / 2), y: s.y + s.h - h, w, h, src: "/diego-world-jaguar.webp", dark: "/diego-world-jaguar-dark.webp", from: 470, to: 620, slide: 10 };
  })(),
  glows: worldLayers.glows,
  water: worldLayers.water,
  stars: worldLayers.stars,
};

// The Home intro's media: the 16:9 set (computers, landscape tablets) and
// the 9:16 phone set (touch screens in portrait).
export const MEDIA_V = "1";
export const INTRO_MEDIA = {
  loop: "/diego-portal-loop.mp4",
  loopWebm: "/diego-portal-loop.webm",
  loopPoster: "/diego-portal-poster.webp",
  transition: "/diego-transition.mp4",
  transitionWebm: "/diego-transition.webm",
  transitionDuration: 7.04,
  cutout: "/diego-portal-cutout.webp",
  landing: "/diego-landing.jpg",
  // the rest after the flight: soft (blurred) copies of the flight's last
  // frame and of the landing the reveal paints, while the hero is read
  transitionLastSoft: "/diego-transition-last-soft.jpg",
  landingSoft: "/diego-landing-soft.jpg",
  // the song that starts with the click or tap (it has to start inside one
  // for a browser to allow sound). None yet: Diego has no release out
  // (intake). Set a path (a short trimmed clip, ~half volume, fade baked in)
  // and the player and its mute button appear.
  song: null,
  // phones: their own 9:16 portal and transition (MOBILE_ADDENDUM.md,
  // MOBILE_TRANSITION.md), every file on the same 9:16 stage
  phone: {
    loop: "/diego-portal-loop-mobile-v2.mp4",
    loopWebm: "/diego-portal-loop-mobile.webm",
    loopPoster: "/diego-portal-poster-mobile-v2.webp",
    transition: "/diego-transition-mobile-v6.mp4",
    transitionWebm: "/diego-transition-mobile-v6.webm",
    transitionFirst: "/diego-transition-mobile-v2-first.webp",
    transitionDuration: 6.96, // the dragonfly clip (docs/transition)
    cutout: "/diego-portal-cutout-mobile.webp",
    // landing: his face first (the kneeling photo, graded to the portal), then
    // the guitar-up photo by the time Tap to Enter comes in
    face: "/diego-portal-face-mobile.webp",
    // the reveal paints the v2 world's landing composite (MOBILE_WORLD_V2.md)
    landing: "/world-m2/landing.jpg",
    transitionLastSoft: "/diego-transition-mobile-v2-last-soft.jpg",
    landingSoft: "/world-m2/landing-soft.jpg",
  },
};

// Diego's story: the About page and the Home world's chapters (after the
// descent, Burnell's split). DRAFT copy for Trevor (content/story.json).
export const STORY_IS_DRAFT = Boolean(story.draft);
const firstPhoto = story.chapters.findIndex((c) => c.type === "photo");
export const ABOUT_STAGES = story.chapters.map((c, i) => {
  if (c.type === "bridge") return { id: c.id, bridge: true, body: (c.body && c.body[0]) || "", showChevron: true };
  if (c.type === "video") return { id: c.id, video: true, showChevron: true };
  if (c.type === "invitation") return { id: c.id, cta: true };
  return {
    id: c.id,
    ...(c.kicker ? { kicker: c.kicker } : {}),
    ...(c.title ? { title: c.title } : {}),
    ...(i === firstPhoto ? { opening: true } : {}),
    media: c.image,
    body: c.body || [],
    showChevron: true,
  };
});
