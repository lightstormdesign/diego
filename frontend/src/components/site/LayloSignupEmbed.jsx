import { useEffect } from "react";

const LAYLO_SDK_SRC = "https://embed.laylo.com/laylo-sdk.js";

// Laylo's own snippet leaves the iframe's height unset, relying on their
// SDK script to measure the drop's real content and resize it after load.
// Left alone, an iframe with no height defaults to the UA's 150px — much
// shorter than the title + input + button this drop renders — so most of
// the form was getting clipped (with scrolling="no", per Laylo's snippet,
// there's no way to reveal the rest). A generous fixed fallback height
// keeps the whole form visible even if that resize script is slow, ad
// blocked, or never fires; the SDK is free to override it once it runs.
const FALLBACK_HEIGHT = 560;

// Template Laylo drop embed (currently unused — Diego has no Laylo drop
// yet; replace the dropId/src below with his when he does), embedded directly on the
// page (distinct from the general text-list LAYLO_URL link used
// elsewhere, which just routes out to Laylo's hosted page). The SDK
// script is shared/idempotent — only injected once even if this embed
// mounts on more than one page.
export const LayloSignupEmbed = () => {
  useEffect(() => {
    if (document.querySelector(`script[src="${LAYLO_SDK_SRC}"]`)) return;
    const script = document.createElement("script");
    script.src = LAYLO_SDK_SRC;
    script.async = true;
    document.body.appendChild(script);
  }, []);

  return (
    <iframe
      id="laylo-drop-6loCz"
      data-testid="laylo-signup-embed"
      title="Join the list"
      frameBorder="0"
      scrolling="no"
      allow="web-share"
      allowTransparency="true"
      style={{ width: "1px", minWidth: "100%", maxWidth: "1000px", height: `${FALLBACK_HEIGHT}px`, border: "none" }}
      src="https://embed.laylo.com?dropId=6loCz&color=000000&minimal=false&theme=light&background=translucent&customTitle=Receive%20love%20letters%20from%20me%20%F0%9F%AB%B6%20%F0%9F%8E%B6&submitButtonText=JOIN"
    />
  );
};
