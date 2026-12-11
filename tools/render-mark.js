// Renders Diego's mark (frontend/src/utils/markSvg.js) to the images the
// site serves: the mark itself with a slight hand-drawn wobble, its soft and
// bright pre-blurred glows (the hero breathes by crossfading them), the
// favicons and the Apple touch icon. Then converts them to WebP/PNG.
//
//   node tools/render-mark.js
//
// Needs Playwright (with its Chromium) and Python with Pillow.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "frontend", "public");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mark-"));

(async () => {
  // load the ESM module as a temporary .mjs copy
  const src = fs.readFileSync(path.join(ROOT, "frontend/src/utils/markSvg.js"), "utf8");
  const mjs = path.join(tmp, "markSvg.mjs");
  fs.writeFileSync(mjs, src);
  const { markSvg } = await import("file://" + mjs);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
  const shot = async (html, file, size) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(tmp, file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  };
  const mark = markSvg({ size: 720, wobble: true });
  await shot(`<div style="width:720px;height:720px">${mark}</div>`, "mark.png", 720);
  // glows: the mark, much larger canvas, blurred; gold and warm white
  const glow = (blur, op, color) =>
    `<div style="width:1368px;height:1368px;display:flex;align-items:center;justify-content:center">` +
    `<div style="width:720px;height:720px;filter:blur(${blur}px) drop-shadow(0 0 ${blur * 2}px ${color});opacity:${op}">${markSvg({ size: 720 })}</div>` +
    `<div style="position:absolute;left:50%;top:50%;width:520px;height:520px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle, ${color} 0%, rgba(243,210,139,0) 70%);opacity:${op * 0.55}"></div></div>`;
  await shot(glow(26, 0.55, "rgba(243,210,139,0.55)"), "glow-soft.png", 1368);
  await shot(glow(18, 0.95, "rgba(255,236,196,0.85)"), "glow-bright.png", 1368);
  // favicon: the mark on midnight, a touch bolder (no wobble at tiny sizes)
  const fav = (size, pad) =>
    `<div style="width:${size}px;height:${size}px;background:radial-gradient(circle,#141a3a 0%,#0b1026 60%,#05070d 100%);display:flex;align-items:center;justify-content:center;border-radius:${size * 0.18}px">` +
    `<div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${markSvg({ size: size - pad * 2 })}</div></div>`;
  await shot(fav(512, 34), "fav-512.png", 512);
  await shot(fav(180, 12), "apple-touch.png", 180);
  await shot(fav(64, 3), "fav-64.png", 64);
  await browser.close();

  execFileSync("python3", [
    "-c",
    `
from PIL import Image
t=${JSON.stringify(tmp)}; p=${JSON.stringify(PUB)}
Image.open(t+'/mark.png').save(p+'/diego-mark.webp',quality=92,method=6)
Image.open(t+'/glow-soft.png').resize((684,684),Image.LANCZOS).save(p+'/diego-mark-glow-soft.webp',quality=86,method=6)
Image.open(t+'/glow-bright.png').resize((684,684),Image.LANCZOS).save(p+'/diego-mark-glow-bright.webp',quality=86,method=6)
Image.open(t+'/fav-512.png').save(p+'/favicon-512.png',optimize=True)
Image.open(t+'/apple-touch.png').convert('RGB').save(p+'/apple-touch-icon.png',optimize=True)
Image.open(t+'/fav-64.png').resize((32,32),Image.LANCZOS).save(p+'/favicon-32.png',optimize=True)
Image.open(t+'/fav-64.png').save(p+'/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
print('ok')
`,
  ], { stdio: "inherit" });
})();
