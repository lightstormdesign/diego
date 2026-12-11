// This site's settings for the editor: which GitHub repo holds it, and
// what to call it. Everything else in src/admin is the same on every
// LightStorm site; only this file changes.

export const SITE = {
  name: "Diego Yirath",
  logo: "/diego-mark.webp",
  repo: "lightstormdesign/diego",
  branch: "main",
};

// What the site editor (/edit) lets you change: one entry per content file
// in src/content/. Each field is a plain form control; nothing here is
// required to be filled in unless marked `required`.
//
// Field types: text (one line), textarea, url, email, list (a list of
// one-line values), items (a list of small cards, e.g. shows), group (a few
// fields that belong together), image, images (a photo gallery), audio,
// video, youtube, select, note.

const linkItems = (key, label, hint, addLabel = "Add link") => ({
  key,
  label,
  hint,
  type: "items",
  addLabel,
  summary: (it) => it.label || "New link",
  fields: [
    { key: "label", label: "Button text", type: "text", placeholder: "e.g. Spotify" },
    { key: "href", label: "Link", type: "url", placeholder: "https://…" },
  ],
});

export const PAGES = [
  {
    file: "home",
    title: "Home",
    blurb: "The words that appear with the North Star",
    fields: [
      { key: "summary", label: "One-line summary", type: "text", hint: "Under the North Star, in the reading serif." },
      { key: "quote", label: "Quote", type: "text", hint: "In the script, under the summary." },
      { key: "intro", label: "Short intro", type: "textarea", hint: "Two or three sentences." },
      { key: "title", label: "Big script line (top right)", type: "text", placeholder: "Follow the North Star" },
      { key: "portalPromptDesktop", label: "Portal prompt on computers", type: "text", placeholder: "Scroll to follow the North Star" },
      { key: "portalButton", label: "Portal button on phones", type: "text", placeholder: "Follow the North Star" },
    ],
  },
  {
    file: "story",
    title: "Your Story",
    blurb: "Your story chapters and their photos",
    fields: [
      {
        key: "chapters",
        label: "Chapters",
        hint: "Shown one per screen, on your About page and at the end of the home page. Use the arrows to change the order.",
        type: "items",
        addLabel: "Add chapter",
        newItem: () => ({ id: `chapter-${Date.now().toString(36)}`, type: "photo", kicker: "", title: "", image: "", body: [] }),
        summary: (it) =>
          it.type === "bridge"
            ? `“${(it.body && it.body[0]) || "Short line"}”`
            : it.type === "video"
              ? "Your music video"
              : it.type === "invitation"
                ? "Closing invitation"
                : it.title || (it.body && it.body[0] ? `${it.body[0].slice(0, 40)}…` : "Photo chapter"),
        badge: (it) => ({ photo: "Photo", bridge: "Line", video: "Video", invitation: "Ending" })[it.type] || "",
        fields: [
          {
            key: "type",
            label: "Kind of chapter",
            type: "select",
            options: [
              { value: "photo", label: "Photo with text" },
              { value: "bridge", label: "Text only (no photo)" },
              { value: "video", label: "Your music video" },
              { value: "invitation", label: "Closing invitation" },
            ],
          },
          { key: "kicker", label: "Small handwritten label above", type: "text", hint: "Optional, e.g. chapter two.", showIf: (it) => it.type === "photo" },
          { key: "title", label: "Title", type: "text", hint: "Optional.", showIf: (it) => it.type === "photo" },
          { key: "image", label: "Photo", type: "image", keep: true, showIf: (it) => it.type === "photo" },
          { key: "body", label: "Paragraphs", type: "list", multiline: true, addLabel: "Add paragraph", showIf: (it) => it.type === "photo" },
          { key: "body", label: "The text", type: "list", multiline: true, max: 1, addLabel: "Add the text", showIf: (it) => it.type === "bridge" },
          {
            key: "_note",
            type: "note",
            text: "This chapter shows your music video, or the closing invitation, automatically. Nothing to fill in.",
            showIf: (it) => it.type === "video" || it.type === "invitation",
          },
        ],
      },
    ],
  },
  {
    file: "tour",
    title: "Tour",
    blurb: "Your upcoming shows",
    fields: [
      {
        key: "dates",
        label: "Upcoming shows",
        hint: "Optional: list shows by hand here instead of Bandsintown. In date order.",
        type: "items",
        addLabel: "Add show",
        summary: (it) => [it.date, it.event].filter(Boolean).join(" · ") || "New show",
        fields: [
          { key: "date", label: "Date", type: "text", placeholder: "e.g. 12/5" },
          { key: "event", label: "Event", type: "text", hint: "The name and time.", placeholder: "e.g. Culture Shrooms · 6–9pm" },
          { key: "location", label: "City or venue", type: "text", placeholder: "e.g. Fort Worth, TX" },
        ],
      },
      { key: "bandsintownArtist", label: "Bandsintown artist name", type: "text", hint: "While the list above is empty, the Tour page shows your Bandsintown dates." },
      { key: "bandsintownUrl", label: "Bandsintown page link", type: "url", hint: "Optional." },
      { key: "liveHistory", label: "Live so far", type: "textarea" },
      { key: "introLine1", label: "Intro line 1", type: "text" },
      { key: "introLine2", label: "Intro line 2", type: "text" },
    ],
  },
  {
    file: "music",
    title: "Music",
    blurb: "Your release, the one song, videos and links",
    fields: [
      {
        key: "focusSong",
        label: "The new release",
        type: "group",
        fields: [
          { key: "title", label: "Title", type: "text" },
          { key: "status", label: "Status", type: "text", placeholder: "e.g. Coming soon / Out now" },
          { key: "about", label: "About it", type: "textarea" },
        ],
      },
      {
        key: "oneSong",
        label: "If you only hear one song",
        type: "group",
        fields: [
          { key: "title", label: "Song title", type: "text" },
          { key: "artists", label: "By", type: "text" },
          { key: "reason", label: "Why this song", type: "textarea", hint: "Your words." },
          { key: "url", label: "YouTube link", type: "url", hint: "A YouTube video link plays right on the page." },
        ],
      },
      { key: "youtubeUrl", label: "Your YouTube channel", type: "url" },
      {
        key: "musicVideos",
        label: "Music videos",
        type: "items",
        addLabel: "Add video",
        summary: (it) => it.title || "New video",
        fields: [
          { key: "url", label: "YouTube link", type: "url" },
          { key: "title", label: "Title", type: "text" },
        ],
      },
      linkItems("platformLinks", "Your artist pages", "Spotify, Apple Music and so on, as they arrive."),
    ],
  },
  {
    file: "epk",
    title: "Press Kit",
    blurb: "Bio, photos, live highlights and your tech rider",
    fields: [
      { key: "bio", label: "Short bio", type: "list", multiline: true, addLabel: "Add paragraph", hint: "The bio bookers read first." },
      { key: "bannerText", label: "Banner line", type: "text" },
      { key: "photos", label: "Press photos", type: "images", hint: "The photos bookers can download, in this order. Add, remove or reorder." },
      {
        key: "stats",
        label: "Big numbers",
        hint: "Optional. Leave empty until the numbers help you.",
        type: "items",
        addLabel: "Add number",
        summary: (it) => [it.value, it.label].filter(Boolean).join(" ") || "New number",
        fields: [
          { key: "value", label: "Number", type: "text", placeholder: "e.g. 40+" },
          { key: "label", label: "What it counts", type: "text", placeholder: "e.g. Live Performances" },
        ],
      },
      { key: "performances", label: "Live highlights", type: "list", addLabel: "Add highlight" },
      {
        key: "pressQuotes",
        label: "Press quotes",
        hint: "The Press section shows once there's at least one.",
        type: "items",
        addLabel: "Add quote",
        summary: (it) => (it.quote ? `“${it.quote.slice(0, 40)}…”` : "New quote"),
        fields: [
          { key: "quote", label: "Quote", type: "textarea" },
          { key: "source", label: "Who said it", type: "text", placeholder: "e.g. a venue or publication" },
          { key: "href", label: "Link to the article", type: "url", hint: "Optional." },
        ],
      },
      {
        key: "techRider",
        label: "Stage plot & tech rider",
        type: "group",
        fields: [
          { key: "lineup", label: "Lineup", type: "textarea", hint: "Solo, or who plays with you." },
          { key: "setLength", label: "Set length", type: "text", placeholder: "e.g. 30–90 minutes" },
          { key: "changeover", label: "Changeover & soundcheck", type: "text" },
          {
            key: "inputs",
            label: "Input list",
            hint: "One per channel, in order.",
            type: "items",
            addLabel: "Add input",
            summary: (it) => it.source || "New input",
            fields: [
              { key: "source", label: "Source", type: "text", placeholder: "e.g. Lead vocal" },
              { key: "mic", label: "Mic or DI", type: "text", placeholder: "e.g. Shure SM58, boom stand" },
            ],
          },
          { key: "monitors", label: "Monitors", type: "text" },
          { key: "venueProvides", label: "Venue provides", type: "list", addLabel: "Add item" },
          { key: "artistBrings", label: "You bring", type: "list", addLabel: "Add item" },
        ],
      },
      { key: "bookingStatus", label: "Booking status", type: "text", placeholder: "e.g. Now Booking for 2027" },
      { key: "bookingCopy", label: "Booking line", type: "text" },
    ],
  },
  {
    file: "links",
    title: "Links & Contact",
    blurb: "Socials, email, hometown and the Artful Mastermind",
    fields: [
      linkItems("socials", "Social links", null),
      { key: "listName", label: "Your list's name", type: "text", placeholder: "the FAMS" },
      { key: "listIncentive", label: "What people get for joining", type: "text" },
      { key: "contactEmail", label: "Contact email", type: "email" },
      { key: "bookingEmail", label: "Booking email", type: "email" },
      { key: "location", label: "Where you're from", type: "text", hint: "Shown in the footer and press kit." },
      {
        key: "mastermind",
        label: "Artful Mastermind",
        type: "group",
        fields: [
          { key: "url", label: "Skool link", type: "url" },
          { key: "name", label: "Name", type: "text" },
        ],
      },
    ],
  },
  {
    file: "mastermind",
    title: "Artful Mastermind",
    blurb: "The Artful Mastermind page",
    fields: [
      { key: "kicker", label: "Small label", type: "text" },
      { key: "headline", label: "Headline", type: "text" },
      { key: "lede", label: "Opening line", type: "textarea" },
      { key: "forYou", label: "Who it's for", type: "list", multiline: true, addLabel: "Add line" },
      {
        key: "whatYouGet",
        label: "What they'll find",
        type: "items",
        addLabel: "Add",
        summary: (it) => it.title || "New",
        fields: [
          { key: "title", label: "Title", type: "text" },
          { key: "body", label: "Words", type: "textarea" },
        ],
      },
      { key: "story", label: "Your story", type: "list", multiline: true, addLabel: "Add paragraph" },
      { key: "vision", label: "The vision", type: "textarea" },
      { key: "healing", label: "Healing note", type: "textarea", hint: "Keep it general: no claims, no substances offered." },
      { key: "ctaLabel", label: "Button text", type: "text" },
      { key: "ctaNote", label: "Under the button", type: "text" },
    ],
  },
];
