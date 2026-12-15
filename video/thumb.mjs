// YouTube thumbnail: the generated picture (Lisa on the right, plum space on the left) with the episode number and title set in Key24 type.
//   node video/thumb.mjs <picture> <number> <headline> <subline> <out.png>
// Writes a 1280x720 PNG (YouTube's thumbnail size). The headline should be 1-2 short words; the subline a few more.
import { chromium } from 'playwright';
import { resolve, dirname, join } from 'node:path';
import { writeFileSync, rmSync } from 'node:fs';

const [picture, number, headline, subline, out] = process.argv.slice(2);
if (!out) { console.error('usage: node video/thumb.mjs <picture> <number> <headline> <subline> <out.png>'); process.exit(1); }
const FONTS = resolve('video/assets/fonts');
const faces = [['Bold', 700], ['SemiBold', 600], ['Medium', 500]]
  .map(([n, w]) => `@font-face{font-family:'IBM Plex Sans';font-weight:${w};src:url('file://${FONTS}/IBMPlexSans-${n}.ttf')}`).join('');

const html = `<style>${faces}*{margin:0;box-sizing:border-box}body{width:1280px;height:720px;overflow:hidden;font-family:'IBM Plex Sans'}</style>
<div style="position:absolute;inset:0;background:url('file://${resolve(picture)}') center/cover"></div>
<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(66,16,67,.55) 0%,rgba(66,16,67,.25) 45%,rgba(66,16,67,0) 60%)"></div>
<div style="position:absolute;left:64px;top:58px;display:flex;align-items:center;gap:14px">
  <div style="background:#fff;color:#541554;font-weight:700;font-size:40px;letter-spacing:-.04em;padding:8px 18px;border-radius:12px">KEY24</div>
  <div style="color:#ead7eb;font-weight:600;font-size:24px;letter-spacing:.2em">CRM TRAINING</div></div>
<div style="position:absolute;left:64px;top:190px;width:640px">
  <div style="display:inline-block;background:#ead7eb;color:#421043;font-weight:700;font-size:34px;padding:6px 18px;border-radius:10px;margin-bottom:18px">#${number}</div>
  <div style="color:#fff;font-weight:700;font-size:150px;line-height:.95;letter-spacing:-.045em;text-transform:uppercase;text-shadow:0 6px 24px rgba(0,0,0,.35);white-space:nowrap" id="h">${headline}</div>
  <div style="width:120px;height:10px;background:#ead7eb;border-radius:5px;margin:28px 0 22px"></div>
  <div style="color:#fff;font-weight:600;font-size:44px;line-height:1.12;letter-spacing:-.01em;text-shadow:0 3px 14px rgba(0,0,0,.35)">${subline}</div></div>`;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
// Opened from a file next to the picture, so the page may load the picture and the fonts.
const file = join(dirname(resolve(out)), `.thumb-${process.pid}.html`);
writeFileSync(file, html);
await page.goto(`file://${file}`, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  const h = document.getElementById('h'); let px = 150; // shrink a long headline to the left half
  while (h.scrollWidth > 640 && px > 60) h.style.fontSize = `${(px -= 4)}px`;
});
rmSync(file);
await page.screenshot({ path: out });
await browser.close();
console.log(out);
