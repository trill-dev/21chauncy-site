// 21chauncy.com: serves the static pages, plus two small live feeds for the home page.
//   /api/sweeping  next street cleaning dates for 21 Chauncy St, from Cambridge's ReCollect schedule
//   /api/weather   weather for 02138, from the National Weather Service
//   /api/snow      whether Cambridge has a snow emergency parking ban, from the city's Snow Center page
// Both are fetched here (not in visitors' browsers) and cached, so visitors only ever talk to 21chauncy.com.

const PLACE = "427C6DB0-2EAB-11E8-A4FE-E0511D231DAA"; // 21 Chauncy St, Cambridge (ReCollect place)
const SERVICE = 762; // Cambridge street sweeping
const TZ = "America/New_York";

const ymd = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d); // YYYY-MM-DD

const json = (data, maxAge) =>
  new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${maxAge}`, "x-robots-tag": "noindex, nofollow" },
  });

async function sweeping() {
  const now = new Date();
  const after = ymd(new Date(now.getTime() - 86400000));
  const before = ymd(new Date(now.getTime() + 400 * 86400000));
  const url = `https://api.recollect.net/api/places/${PLACE}/services/${SERVICE}/events?nomerge=1&hide=reminder_only&after=${after}&before=${before}&locale=en-US`;
  const r = await fetch(url, { cf: { cacheTtl: 21600, cacheEverything: true } });
  if (!r.ok) throw new Error(`sweeping ${r.status}`);
  const data = await r.json();
  const events = [];
  for (const e of data.events || []) {
    for (const f of e.flags || []) {
      const m = /^street_sweeping_(odd|even)$/.exec(f.name || "");
      if (m) events.push({ day: e.day, side: m[1] });
    }
  }
  events.sort((a, b) => a.day.localeCompare(b.day));
  return { today: ymd(now), events };
}

// Weather for 02138 from the National Weather Service: the official forecast for the
// 2.5 km forecast square that covers Chauncy St (gridpoint BOX/69,101), for this hour and the next two periods.
const NWS = { headers: { "user-agent": "21chauncy.com neighbors site", accept: "application/geo+json" } };
const GRID = "https://api.weather.gov/gridpoints/BOX/69,101";
const sentence = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "");

async function weather() {
  const [hrR, fcR] = await Promise.all([
    fetch(`${GRID}/forecast/hourly`, { ...NWS, cf: { cacheTtl: 900, cacheEverything: true } }),
    fetch(`${GRID}/forecast`, { ...NWS, cf: { cacheTtl: 1800, cacheEverything: true } }),
  ]);
  if (!fcR.ok) throw new Error(`forecast ${fcR.status}`);
  const periods = (await fcR.json()).properties.periods.slice(0, 2).map((p) => ({
    name: p.name, temp: p.temperature, day: p.isDaytime, text: sentence(p.shortForecast),
  }));
  let now = null;
  if (hrR.ok) {
    const t = Date.now();
    const h = (await hrR.json()).properties.periods.find((p) => Date.parse(p.startTime) <= t && t < Date.parse(p.endTime));
    if (h) now = { temp: h.temperature, sky: sentence(h.shortForecast), day: h.isDaytime, wind: Math.max(0, ...String(h.windSpeed || "").match(/\d+/g)?.map(Number) || [0]) };
  }
  return { now, periods };
}

// Snow emergency: the "Parking Ban" card on cambridgema.gov/snow. It is green with "Ended ..." when there
// is no ban; a ban counts when the card is not green or its text says it is in effect, starting or declared.
const unescape = (t) => t.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#39;|&rsquo;/g, "\u2019").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
async function snow() {
  const r = await fetch("https://www.cambridgema.gov/snow", { headers: { "user-agent": "21chauncy.com neighbors site" }, cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) throw new Error(`snow ${r.status}`);
  const html = await r.text();
  const m = /<li class="card ([^"]*)">(?:(?!<\/li>)[\s\S])*?<div class="title">\s*Parking Ban\s*<\/div>\s*<div class="status">([^<]*)<\/div>/i.exec(html);
  if (!m) return { ban: false, status: null };
  const color = m[1].trim().toLowerCase(), status = unescape(m[2]);
  const over = /\b(ended|lifted|cancel+ed|no (parking )?ban|not in effect|none)\b/i.test(status);
  const ban = !over && (color !== "green" || /effect|begin|start|declar|until|active/i.test(status));
  return { ban, status, color };
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === "/api/sweeping") return json(await sweeping(), 3600);
      if (pathname === "/api/weather") return json(await weather(), 600);
      if (pathname === "/api/snow") return json(await snow(), 300);
    } catch (err) {
      return json({ error: "unavailable" }, 60);
    }
    if (pathname.startsWith("/api/")) return new Response("Not found", { status: 404, headers: { "x-robots-tag": "noindex, nofollow" } });
    // Ask search engines not to list anything on this site, pages and files alike.
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set("x-robots-tag", "noindex, nofollow");
    return out;
  },
};
