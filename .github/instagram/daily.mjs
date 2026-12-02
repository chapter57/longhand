// Draws the daily Instagram carousel, assets/instagram/daily/<month>-<day>-<n>.jpg
// (1080×1350), from the day's almanac entry and _data/social.yml, in the
// site's black-and-red look:
//
//   1  the cover: the writer's portrait, name, date and the entry's note
//   2  the evening reading (a public-domain poem or passage), or, for a
//      writer still in copyright, a few words about them in our own
//   3  where to start: the book to read first
//   4  follow, save and share (the same slide every day: daily/end.jpg)
//
//   npm install playwright js-yaml   (once)
//   node .github/instagram/daily.mjs [month-day ...]
//
// With no arguments it draws every day that has an evening post. The evening
// post (.github/scripts/post_almanac.py) uses these slides when they exist,
// and the single quote card when they don't.
import { chromium } from "playwright";
import yaml from "js-yaml";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "assets/instagram/daily");
const days = yaml.load(fs.readFileSync(path.join(root, "_data/social.yml"), "utf8"));
const entries = Object.fromEntries(fs.readdirSync(path.join(root, "_almanac")).map((f) => {
  const e = yaml.load(fs.readFileSync(path.join(root, "_almanac", f), "utf8").split("---")[1]);
  return [`${e.month}-${e.day}`, e];
}));
const portraits = path.join(root, ".github/instagram/portraits");
const credits = yaml.load(fs.readFileSync(path.join(portraits, "credits.yml"), "utf8")) || {};
const only = process.argv.slice(2);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
const font = (f) => "data:font/woff2;base64," + fs.readFileSync(path.join(root, "fonts", f)).toString("base64");
const curly = (s) => String(s)
  .replace(/(^|[\s(\[—-])"/g, "$1“").replace(/"/g, "”")
  .replace(/(^|[\s(\[—-])'/g, "$1‘").replace(/'/g, "’");
const esc = (s) => curly(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const isPoem = (t) => t.includes("\n") && t.split("\n").every((l) => l.length <= 72);

const style = `
@font-face { font-family: N; font-style: normal; font-weight: 200 800; src: url(${font("Newsreader-normal.woff2")}); }
@font-face { font-family: N; font-style: italic; font-weight: 200 800; src: url(${font("Newsreader-italic.woff2")}); }
@font-face { font-family: M; font-weight: 500; src: url(${font("IBMPlexMono-normal-500.woff2")}); }
html, body { margin: 0; }
.s { width: 1080px; height: 1350px; box-sizing: border-box; position: relative; overflow: hidden;
  background: #F4F1EA; color: #141414; font-family: N; display: flex; flex-direction: column; padding: 92px 96px 84px; }
.top { font: 500 22px/1 M; letter-spacing: 0.14em; text-transform: uppercase;
  border-top: 3px solid currentColor; padding-top: 22px; display: flex; justify-content: space-between; }
.top b { font-weight: 500; color: #B8321A; }
.foot { font: 500 21px/1 M; letter-spacing: 0.12em; text-transform: uppercase; color: #6E6A62;
  display: flex; justify-content: space-between; }
.mid { flex: 1; display: flex; flex-direction: column; justify-content: safe center; min-height: 0; overflow: hidden; padding: 56px 0; }
.kick { font: 500 24px/1.3 M; letter-spacing: 0.14em; text-transform: uppercase; color: #B8321A; margin-bottom: 36px; }
.fit { overflow: hidden; }
/* 1 cover */
.cover { padding: 0; background: #141414; color: #F4F1EA; }
.cover img { position: absolute; left: 0; top: 0; width: 100%; height: 74%; object-fit: cover; object-position: 50% 20%;
  filter: grayscale(1) contrast(1.06); }
.cover .shade { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(20,20,20,.45) 0%, rgba(20,20,20,0) 16%,
  rgba(20,20,20,0) 40%, rgba(20,20,20,.92) 66%, #141414 76%); }
.cover .in { position: relative; height: 100%; box-sizing: border-box; padding: 84px 96px 76px; display: flex; flex-direction: column; }
.cover .words { margin: auto -96px -76px; padding: 150px 96px 76px;
  background: linear-gradient(to bottom, rgba(20,20,20,0) 0, rgba(20,20,20,.9) 110px, #141414 150px); }
.cover .kick { margin: 0 0 18px; color: #E0674B; }
.cover h1 { font: 600 104px/1.0 N; letter-spacing: -0.02em; margin: 0 0 26px; }
.cover .sub { font: italic 400 44px/1.28 N; color: #E6E1D6; max-height: 228px; }
.cover .row { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 36px; gap: 40px; }
.cover .credit { font: 500 15px/1.4 M; letter-spacing: 0.04em; color: #8F8A80; max-width: 660px; }
.cover .swipe { font: 500 24px/1 M; letter-spacing: 0.12em; text-transform: uppercase; white-space: nowrap; color: #E0674B; }
.cover.bare .in { justify-content: flex-end; }
.cover.bare h1 { font-size: 132px; }
/* 2 reading */
.mark { font: 600 200px/1 N; color: #B8321A; height: 110px; overflow: hidden; margin-top: -10px; }
.title { font: italic 500 40px/1.25 N; color: #B8321A; margin: 0 0 30px; }
.text { font: italic 400 60px/1.34 N; letter-spacing: -0.005em; }
.text .ln { padding-left: 1.1em; text-indent: -1.1em; }
.text .gap { height: 0.6em; }
.about { font: 400 58px/1.32 N; letter-spacing: -0.01em; }
.by { font: 500 23px/1.5 M; letter-spacing: 0.06em; text-transform: uppercase; color: #4A4740; margin-top: 44px;
  border-top: 2px solid #141414; padding-top: 22px; }
/* 3 start */
.start h2 { font: italic 600 112px/1.02 N; letter-spacing: -0.02em; margin: 0 0 24px; }
.start .who { font: 500 28px/1.4 M; letter-spacing: 0.08em; text-transform: uppercase; color: #4A4740; margin-bottom: 56px; }
.start p { font: 400 44px/1.4 N; margin: 0; max-width: 860px; }
.start .where { margin-top: 56px; display: inline-block; font: 500 24px/1 M; letter-spacing: 0.1em; text-transform: uppercase;
  color: #F4F1EA; background: #B8321A; padding: 22px 28px; align-self: flex-start; }
/* 4 end */
.end { background: #141414; color: #F4F1EA; }
.end h2 { font: 600 92px/1.04 N; letter-spacing: -0.02em; margin: 0 0 30px; }
.end .handle { font: italic 500 56px/1 N; color: #E0674B; margin: 0 0 64px; }
.end ul { margin: 0; padding: 0; }
.end li { font: 400 42px/1.4 N; list-style: none; margin: 0 0 22px; padding-left: 60px; position: relative; }
.end li::before { content: "→"; position: absolute; left: 0; color: #E0674B; font-family: M; }
.end .foot { color: #8F8A80; }
`;

const when = (e) => {
  const lead = { Born: "Born", Died: "Died", Published: "Published" }[e.kind] || "On this day";
  const year = e.year < 0 ? `${-e.year} BC` : e.year;
  return `${lead} ${MONTHS[e.month - 1]} ${e.day}, ${year}`;
};
const top = (n, date) => `<div class="top"><span>The Longhand Almanac</span><b>${date} · ${n} / 4</b></div>`;
const foot = (last) => `<div class="foot"><span>@longhandliterature</span><span>${last ? "longhandlit.com" : "Swipe →"}</span></div>`;

function cover(e, key) {
  const c = credits[key];
  const file = c && c.pictured === e.name && c.license ? path.join(portraits, c.file) : "";
  const has = file && fs.existsSync(file);
  const img = has ? `<img src="data:image/${file.endsWith(".png") ? "png" : "jpeg"};base64,${fs.readFileSync(file).toString("base64")}">` : "";
  const artist = c && String(c.artist || "").replace(/^(.+)\1$/, "$1");
  const credit = has ? `Portrait: ${esc(artist || "unknown artist")}${c.date ? ", " + esc(String(c.date).replace(/date QS.*$/, "")) : ""}. ${esc(c.license)}, via Wikimedia Commons.` : "";
  return `<div class="s cover${has ? "" : " bare"}">${img}<div class="shade"></div><div class="in">
    <div class="top"><span>The Longhand Almanac</span><b style="color:#E0674B">1 / 4</b></div>
    <div class="words"><div class="kick">${esc(when(e))}</div><h1 class="fit" data-min="64">${esc(e.name)}</h1>
    <div class="sub fit" data-min="32">${esc(e.note)}</div>
    <div class="row"><div class="credit">${credit}</div><div class="swipe">Swipe →</div></div></div></div></div>`;
}

function reading(e, d, date) {
  const p = d.evening;
  if (p.about) {
    return `<div class="s">${top(2, date)}<div class="mid"><div class="kick">In a few words</div>
      <div class="about fit" data-min="36">${esc(String(p.about).trim().split(/\s+/).join(" "))}</div></div>${foot()}</div>`;
  }
  const text = String(p.text).trim();
  const body = isPoem(text)
    ? text.split("\n").map((l) => l.trim() ? `<div class="ln">${esc(l)}</div>` : `<div class="gap"></div>`).join("")
    : esc(text.split(/\s+/).join(" "));
  return `<div class="s">${top(2, date)}<div class="mid"><div class="kick">An evening reading</div><div class="mark">“</div>
    <div class="title">${esc(p.title)}</div><div class="text fit" data-min="30">${body}</div>
    <div class="by">${esc(p.author)} · ${esc(p.source)}</div></div>${foot()}</div>`;
}

function start(e, date) {
  const person = ["Born", "Died"].includes(e.kind);
  const title = e.buy || e.name;
  const who = person && e.buy ? `by ${e.name.replace(/ \(.*\)$/, "")}` : "";
  const line = e.buy
    ? "Find it at an independent bookstore, through our Bookshop.org shelf."
    : `${e.read_label || "Read it free"}, through the almanac.`;
  return `<div class="s start">${top(3, date)}<div class="mid"><div class="kick">Where to start</div>
    <h2 class="fit" data-min="60">${esc(title)}</h2>${who ? `<div class="who">${esc(who)}</div>` : ""}
    <p>${esc(line)}</p><div class="where">Link in bio</div></div>${foot()}</div>`;
}

const end = `<div class="s end"><div class="top"><span>The Longhand Almanac</span><b style="color:#E0674B">4 / 4</b></div><div class="mid">
  <h2>One great writer, every day.</h2><div class="handle">Follow @longhandliterature</div>
  <ul><li>Save this for your reading list</li><li>Send it to a friend who reads</li><li>The whole story is at the link in our bio</li></ul>
  </div>${foot(true)}</div>`;

// Shrinks each .fit element's type until it fits its space.
const shrink = () => {
  const s = document.querySelector(".s");
  for (const el of document.querySelectorAll(".fit")) {
    const min = +el.dataset.min || 24;
    let size = parseFloat(getComputedStyle(el).fontSize);
    const over = () => s.scrollHeight > s.clientHeight + 1 || el.scrollHeight > el.clientHeight + 1
      || el.scrollWidth > el.clientWidth + 1 || (el.closest(".mid") && el.closest(".mid").scrollHeight > el.closest(".mid").clientHeight + 1);
    while (over() && size > min) { size -= 2; el.style.fontSize = size + "px"; }
  }
};

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const tab = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
fs.mkdirSync(out, { recursive: true });
const draw = async (html, file) => {
  await tab.setContent(`<!doctype html><meta charset="utf-8"><style>${style}</style>${html}`);
  await tab.evaluate(() => document.fonts.ready);
  await tab.evaluate(shrink);
  await tab.locator(".s").screenshot({ path: path.join(out, file), type: "jpeg", quality: 86 });
};
if (!only.length || only.includes("end")) await draw(end, "end.jpg");
for (const d of days) {
  const key = `${d.month}-${d.day}`, e = entries[key];
  if (!d.evening || !e || (only.length && !only.includes(key))) continue;
  const date = `${MONTHS[d.month - 1].slice(0, 3)} ${d.day}`;
  await draw(cover(e, key), `${key}-1.jpg`);
  await draw(reading(e, d, date), `${key}-2.jpg`);
  await draw(start(e, date), `${key}-3.jpg`);
  console.log("drew", key);
}
await browser.close();
