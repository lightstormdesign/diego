// Diego Yirath's site on Cloudflare: the built site is served as static
// assets; this worker only runs for the paths in "run_worker_first"
// (wrangler.jsonc): /api/* (the forms and the FAMS list: worker/forms.js;
// the site editor's GitHub sign-in: worker/editor-auth.js), each page (to
// write that page's title and description into its HTML:
// frontend/src/data/seo.js), /robots.txt and /sitemap.xml.
//
// (Soleil's template also ran her Etsy shop here; Diego has no shop, so
// that part is gone. His Artful Mastermind page links out to Skool.)

import { PAGE_SEO, DEFAULT_IMAGE, seoFor } from "../frontend/src/data/seo.js";
import { editorAuth, editorCallback } from "./editor-auth.js";
import { contact, signup, signupsCsv, signupsJson } from "./forms.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // www.<domain> -> <domain>, so there's one address: the editor's GitHub
    // sign-in only knows that one, and the editor's sign-in is kept per
    // address
    if (url.hostname.startsWith("www.") && (request.method === "GET" || request.method === "HEAD")) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/edit" || url.pathname.startsWith("/edit/") || url.pathname === "/admin") return env.ASSETS.fetch(request);
    // the forms and the list (worker/forms.js)
    if (url.pathname === "/api/contact") return contact(request, env, ctx);
    if (url.pathname === "/api/signup") return signup(request, env, ctx);
    if (url.pathname === "/api/signups.csv") return signupsCsv(request, env);
    if (url.pathname === "/api/signups") return signupsJson(request, env);
    // the site editor's GitHub sign-in (worker/editor-auth.js)
    if (url.pathname === "/api/auth") return editorAuth(request, env);
    if (url.pathname === "/api/callback") return editorCallback(request, env);
    if (url.pathname.startsWith("/api/")) return json({ error: "not found" }, 404);
    if (url.pathname === "/robots.txt") return robots(url);
    if (url.pathname === "/sitemap.xml") return sitemap(url);
    return page(request, env, url);
  },
};

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extra },
  });

// ---- search & link previews ----

// The page's own title, description, link preview and canonical address,
// written into the HTML on the way out (the site itself is one HTML file).
async function page(request, env, url) {
  const res = await env.ASSETS.fetch(request);
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const seo = seoFor(url.pathname);
  const pageUrl = `${url.origin}${url.pathname === "/" ? "/" : url.pathname.replace(/\/+$/, "")}`;
  const image = `${url.origin}${seo.image || DEFAULT_IMAGE}`;
  const set = (attr) => ({ element: (el) => el.setAttribute("content", attr) });
  return new HTMLRewriter()
    .on("title", { element: (el) => el.setInnerContent(seo.title) })
    .on('meta[name="description"]', set(seo.description))
    .on('meta[property="og:title"]', set(seo.title))
    .on('meta[property="og:description"]', set(seo.description))
    .on('meta[property="og:image"]', set(image))
    .on('meta[name="twitter:title"]', set(seo.title))
    .on('meta[name="twitter:description"]', set(seo.description))
    .on("head", {
      element: (el) => {
        el.append(`<link rel="canonical" href="${pageUrl}" />`, { html: true });
        el.append(`<meta property="og:url" content="${pageUrl}" />`, { html: true });
        el.append(`<meta name="twitter:image" content="${image}" />`, { html: true });
      },
    })
    .transform(res);
}

function robots(url) {
  return new Response(`User-agent: *\nAllow: /\nDisallow: /edit\nDisallow: /admin\n\nSitemap: ${url.origin}/sitemap.xml\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

function sitemap(url) {
  const paths = Object.keys(PAGE_SEO);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${url.origin}${p}</loc></url>`).join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8" } });
}

