// Each page's title and description, for search results and link previews.
// Used twice: the server writes them into the page's HTML as it's sent
// (worker/index.js, so Google and link previews in iMessage, Instagram etc.
// see them without running the site), and the site updates the tab title as
// visitors move between pages (PageMeta in App.js). Plain JavaScript, no
// imports, so the worker can use it as is.
export const SITE_NAME = "Diego Yirath";
export const DEFAULT_IMAGE = "/diego-og.jpg";

export const PAGE_SEO = {
  "/": {
    title: "Diego Yirath · Follow the North Star",
    description:
      "Diego Yirath is a singer-songwriter from Fort Worth, Texas. Peaceful, fiery, introspective, healing, expansive songs, and a reminder that we are the light of the world, always enough, always loved.",
  },
  "/about": {
    title: "About Diego Yirath · His Story",
    description: "From freestyle circles to a long road of healing and back to the guitar: the story of Diego Yirath, singer-songwriter from Fort Worth, Texas.",
  },
  "/music": {
    title: "Music · Diego Yirath",
    description: "Follow the North Star, Diego Yirath's first release, is on its way. Join the FAMS to hear it first, and find him on YouTube.",
  },
  "/tour": {
    title: "Shows · Diego Yirath",
    description: "Upcoming shows from Diego Yirath in Fort Worth and DFW. Join the FAMS to hear about new dates first.",
  },
  "/epk": {
    title: "EPK & Booking · Diego Yirath",
    description: "Electronic press kit for Diego Yirath: bio, photos, live history and booking for shows, ceremonies and creative gatherings.",
  },
  "/connect": {
    title: "Join the FAMS · Diego Yirath",
    description: "Unreleased songs, behind-the-scenes, inspirational texts, and perks at live events. Join Diego Yirath's FAMS list.",
  },
  "/community": {
    title: "Community · Diego Yirath",
    description: "Join the FAMS and the Artful Mastermind: Diego Yirath's community of artists emerging their art together.",
  },
  "/artful-mastermind": {
    title: "The Artful Mastermind · Diego Yirath",
    description:
      "A creative cohort for artists who feel stuck and know it's time to emerge their artist: support, community, guidance, collaboration and immersive creative experiences, led by Diego Yirath.",
  },
  "/privacy": {
    title: "Privacy Policy · Diego Yirath",
    description: "What Diego Yirath's website collects through its forms and the FAMS list, how it's used, and your choices.",
  },
  "/contact": {
    title: "Contact · Diego Yirath",
    description: "Get in touch with Diego Yirath for bookings, collaborations and the Artful Mastermind.",
  },
};

export const seoFor = (path) => {
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return PAGE_SEO[clean] || PAGE_SEO["/"];
};
