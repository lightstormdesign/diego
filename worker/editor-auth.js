// GitHub sign-in for the site editor (/edit, frontend/src/admin), Jenn Rock's
// editor on a Worker. Step 1 (/api/auth) sends the browser to GitHub; step 2
// (/api/callback) trades GitHub's one-time code for the signed-in person's
// own access token, keeps it in this site's browser storage (where /edit
// reads it) and goes back to /edit. The editor then saves through GitHub
// with that token, so only GitHub accounts that can push to the site's repo
// can publish. Needs a GitHub OAuth app (callback https://<site>/api/callback)
// and its two values in the worker's secrets:
//
//   GITHUB_CLIENT_ID      the OAuth app's Client ID
//   GITHUB_CLIENT_SECRET  one of its client secrets
const TOKEN_KEY = "diego-editor-token";

const text = (body, status) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

export function editorAuth(request, env) {
  if (!env.GITHUB_CLIENT_ID) return text("The site editor isn't connected yet: GITHUB_CLIENT_ID is not set in Cloudflare.", 500);
  const origin = new URL(request.url).origin;
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${origin}/api/callback`,
    scope: "repo,user",
    state,
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://github.com/login/oauth/authorize?${params}`,
      // the state comes back on the callback; checking it there stops
      // anyone else's sign-in from being slipped into this one
      "Set-Cookie": `editor_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      "Cache-Control": "no-store",
    },
  });
}

export async function editorCallback(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)editor_oauth_state=([a-f0-9]+)/)?.[1];

  const page = (script) =>
    new Response(
      `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"></head>
<body style="margin:0;background:#08090a;color:#f6f2ea;font:16px -apple-system,sans-serif"><script>${script}</script></body></html>`,
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Set-Cookie": "editor_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
        },
      }
    );
  const fail = (message) =>
    page(`var p = document.createElement("p");
p.style.cssText = "padding:32px 24px;line-height:1.5";
p.textContent = ${JSON.stringify(message + " ")};
var a = document.createElement("a");
a.href = "/edit";
a.textContent = "Try again";
a.style.color = "#e3c39c";
p.appendChild(a);
document.body.appendChild(p);`);

  if (!code || !state || state !== cookieState) return fail("Sign-in expired or was interrupted.");

  try {
    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "diego-site-editor" },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });
    const data = await r.json();
    if (!data.access_token) return fail(data.error_description || "GitHub didn't sign you in.");
    return page(`try { localStorage.setItem(${JSON.stringify(TOKEN_KEY)}, ${JSON.stringify(data.access_token)}); } catch (e) {}
location.replace("/edit");`);
  } catch (e) {
    return fail("Couldn't reach GitHub.");
  }
}
