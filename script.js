// ---------- Klukka (Ísland) ----------
const TIMEZONE = "Atlantic/Reykjavik";

const timeFormat = new Intl.DateTimeFormat("is-IS", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

// Nöfn skrifuð beint svo þau séu alltaf á íslensku, óháð vafra.
const WEEKDAYS = ["sunnudagur", "mánudagur", "þriðjudagur", "miðvikudagur", "fimmtudagur", "föstudagur", "laugardagur"];
const MONTHS = ["janúar", "febrúar", "mars", "apríl", "maí", "júní", "júlí", "ágúst", "september", "október", "nóvember", "desember"];

const dateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: TIMEZONE,
  weekday: "short",
  day: "numeric",
  month: "numeric",
  year: "numeric",
});

const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function formatDate(now) {
  const p = Object.fromEntries(dateParts.formatToParts(now).map((x) => [x.type, x.value]));
  const weekday = WEEKDAYS[WEEKDAY_INDEX[p.weekday]];
  const month = MONTHS[Number(p.month) - 1];
  return `${weekday} ${p.day}. ${month} ${p.year}`;
}

const timeEl = document.getElementById("time");
const dateEl = document.getElementById("date");

function tick() {
  const now = new Date();
  timeEl.textContent = timeFormat.format(now);
  dateEl.textContent = formatDate(now);
}

tick();
setInterval(tick, 1000);

// ---------- Verð ----------
//
// Sýnt er alltaf venjulegt verð, nema á meðan happy hour stendur yfir á
// viðkomandi bar (miðað við íslenskan tíma). Venjulegt verð hvers bars er
// yfirleitt óþekkt; þá er sýnt dæmigert verð í Reykjavík (TYPICAL_REGULAR),
// merkt sem áætlað.

// Mörk fyrir litinn miðað við verðið sem er sýnt (verð á glasi, kr.):
// grænt ≤ 1.300, gult 1.301–1.700, rautt ≥ 1.701.
const GREEN_MAX = 1300;
const YELLOW_MAX = 1700;

// Dæmigert verð á bjór á krana utan happy hour (Guide to Iceland, 2026)
const TYPICAL_REGULAR = { min: 1700, max: 1900 };

// Þúsundaskil með punkti, t.d. 1.290
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const SHORT_DAYS = ["sun", "mán", "þri", "mið", "fim", "fös", "lau"];

// Tími núna á Íslandi: { dow: 0–6 (0 = sunnudagur), min: mínútur frá miðnætti }.
// Til prófunar má setja ?t=17:00 (og ?d=0–6) í slóðina.
const nowParts = new Intl.DateTimeFormat("en-US", {
  timeZone: TIMEZONE,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// „Klukkan“ flipinn: notandinn getur skoðað verð og opnunartíma á öðrum tíma en núna.
let timeOverride = null; // { min, dow } þar sem dow = null þýðir dagurinn í dag
function icelandNow() {
  const q = new URLSearchParams(location.search);
  const p = Object.fromEntries(nowParts.formatToParts(new Date()).map((x) => [x.type, x.value]));
  let dow = WEEKDAY_INDEX[p.weekday];
  let min = Number(p.hour) * 60 + Number(p.minute);
  const t = /^(\d{1,2}):(\d{2})$/.exec(q.get("t") || "");
  if (t) min = Number(t[1]) * 60 + Number(t[2]);
  if (q.has("d") && /^[0-6]$/.test(q.get("d"))) dow = Number(q.get("d"));
  if (timeOverride) return { dow: timeOverride.dow == null ? dow : timeOverride.dow, min: timeOverride.min };
  return { dow, min };
}

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const windowDays = (w) => w.days || [0, 1, 2, 3, 4, 5, 6];
const isActive = (w, now) =>
  windowDays(w).includes(now.dow) && toMin(w.from) <= now.min && now.min < toMin(w.to);

// Hvaða verð gildir núna á þessum bar?
//   kind "happy"   – happy hour stendur yfir (price, until)
//   kind "regular" – þekkt venjulegt verð bars
//   kind "typical" – verð bars óþekkt, dæmigert verð áætlað
function priceNow(bar, now) {
  const w = (bar.happy || []).find((x) => x.price != null && isActive(x, now));
  if (w) return { kind: "happy", price: w.price, until: w.to };
  if (bar.regular != null) return { kind: "regular", price: bar.regular };
  return { kind: "typical", price: null };
}

// Næsta happy hour í dag (ef eitthvert er eftir)
function nextHappyToday(bar, now) {
  const later = (bar.happy || [])
    .filter((x) => windowDays(x).includes(now.dow) && toMin(x.from) > now.min)
    .sort((a, b) => toMin(a.from) - toMin(b.from));
  return later[0] || null;
}

const perLiter = (bar, st) => (st.price != null ? (st.price / bar.ml) * 1000 : Infinity);

function colorOf(bar, st) {
  if (st.kind === "typical") return "grey";
  if (st.price <= GREEN_MAX) return "green";
  if (st.price <= YELLOW_MAX) return "yellow";
  return "red";
}

const pinText = (st) => (st.price != null ? fmt(st.price) : "?");

const sizeText = (bar) => (bar.mlAssumed ? `${bar.ml} ml (stærð óstaðfest)` : `${bar.ml} ml`);

const bars = BARS.slice();
const states = new Map(); // bar -> priceNow(...) núna
let sorted = bars;

// ---------- Leit, aldur verðs, niðurtalning, vegalengd ----------

// Gerir texta samanburðarhæfan: lágstafir, án broddstafa (ö→o, á→a), og
// íslenskir sérstafir skrifaðir með latneskum stöfum (þ→th, ð→d, æ→ae).
const norm = (s) =>
  s.toLowerCase()
    .replace(/þ/g, "th").replace(/ð/g, "d").replace(/æ/g, "ae")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

let query = "";
let hideClosed = false; // fela bari sem vitað er að eru lokaðir núna
const filters = { hh: false, open: false, cheap: false }; // síur (flipar)
// Verð telst óstaðfest ef `note` segir það (ÓSTAÐFEST); null = ekkert verð.
const priceVerified = (bar, st) => (st.price == null ? null : !/ÓSTAÐFEST/i.test(bar.note || ""));
const matches = (bar) => {
  if (query && !norm(`${bar.name} ${bar.address}`).includes(query)) return false;
  if (filters.hh || filters.open || filters.cheap) {
    const st = states.get(bar);
    if (filters.hh && !(st && st.kind === "happy")) return false;
    if (filters.cheap && !(st && st.price != null && st.price <= GREEN_MAX)) return false;
    if (filters.open) {
      const os = openStatus(bar, icelandNow());
      if (!(os && os.open)) return false;
    }
  }
  if (hideClosed) {
    const os = openStatus(bar, icelandNow());
    if (os && !os.open) return false;
  }
  return true;
};

// Dagsetning í dag á Íslandi (YYYY-MM-DD)
const todayIs = () => new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
const OLD_AFTER_DAYS = 180;

// Aldur verðs út frá bar.updated; null ef verð er óstaðfest.
function priceAge(bar) {
  if (!bar.updated) return null;
  const days = Math.round((Date.parse(todayIs()) - Date.parse(bar.updated)) / 86400000);
  let text;
  if (days <= 0) text = "í dag";
  else if (days === 1) text = "í gær";
  else if (days < 14) text = `fyrir ${days} dögum`;
  else if (days < 60) text = `fyrir ${Math.floor(days / 7)} vikum`;
  else text = `fyrir ${Math.floor(days / 30)} mánuðum`;
  return { days, text, old: days > OLD_AFTER_DAYS };
}

const MONTHS_IS = ["jan.", "feb.", "mars", "apr.", "maí", "jún.", "júl.", "ágú.", "sep.", "okt.", "nóv.", "des."];
const DAY_NAMES_IS = ["sunnudag", "mánudag", "þriðjudag", "miðvikudag", "fimmtudag", "föstudag", "laugardag"];
function fmtDateIs(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day}. ${MONTHS_IS[month - 1]} ${year}`;
}
// Flipi um staðfest/óstaðfest verð með dagsetningunni þegar nýjasta verðið var skráð
function verifiedChip(bar, st) {
  const ver = priceVerified(bar, st);
  if (ver === null) return null;
  const date = bar.updated ? fmtDateIs(bar.updated) : null;
  const age = priceAge(bar);
  if (ver) {
    const old = !!(age && age.old);
    return {
      text: date ? `✓ Staðfest verð síðan ${date}${old ? " (gamalt)" : ""}` : "✓ Staðfest verð",
      short: date ? `${old ? "Gamalt verð" : "✓ Staðfest"} ${date}` : "✓ Staðfest",
      cls: old ? "v-old" : "v-ok",
      tag: old ? "tag-old" : "tag-ok",
    };
  }
  return {
    text: date ? `Óstaðfest verð (skráð ${date})` : "Óstaðfest verð",
    short: date ? `Óstaðfest · skráð ${date}` : "Óstaðfest verð",
    cls: "v-unc",
    tag: "tag-unc",
  };
}

// „eftir 25 mín.“ / „eftir 2 klst. 10 mín.“
function inText(mins) {
  if (mins < 60) return `eftir ${mins} mín.`;
  const h = Math.floor(mins / 60);
  const r = mins % 60;
  return `eftir ${h} klst.${r ? ` ${r} mín.` : ""}`;
}

// ---------- Opnunartími ----------
// bar.hours: { 0..6: [opnar, lokar] | null }, sjá bars.js. Óþekktur tími er
// aldrei giskaður; þá er ekkert sagt um hvort opið sé.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // mánudagur fyrst

// Opið núna? Skilar null ef opnunartími er óþekktur, annars
// { open: true, closesIn } eða { open: false, nextText }.
function openStatus(bar, now) {
  if (!bar.hours) return null;
  const today = bar.hours[now.dow];
  const yesterday = bar.hours[(now.dow + 6) % 7];

  // Opið frá því í gær (lokar eftir miðnætti)?
  if (yesterday && toMin(yesterday[1]) < toMin(yesterday[0]) && now.min < toMin(yesterday[1])) {
    return { open: true, closesIn: toMin(yesterday[1]) - now.min, until: yesterday[1] };
  }
  if (today) {
    const o = toMin(today[0]);
    const c = toMin(today[1]);
    const crosses = c <= o;
    if (now.min >= o && (crosses || now.min < c)) {
      return { open: true, closesIn: (crosses ? c + 1440 : c) - now.min, until: today[1] === "24:00" ? "00:00" : today[1] };
    }
    if (now.min < o) return { open: false, nextText: `opnar kl. ${today[0]}` };
  }
  for (let i = 1; i <= 7; i++) {
    const d = (now.dow + i) % 7;
    if (bar.hours[d]) {
      const when = i === 1 ? "á morgun" : `á ${WEEKDAYS[d]}`;
      return { open: false, nextText: `opnar ${when} kl. ${bar.hours[d][0]}` };
    }
  }
  return { open: false, nextText: "" };
}

// Stutt texti fyrir lista
function openShort(os) {
  if (!os) return "";
  if (os.open) {
    return os.closesIn <= 60 ? `Opið · lokar eftir ${os.closesIn} mín.` : `Opið til ${os.until}`;
  }
  return os.nextText ? `Lokað · ${os.nextText}` : "Lokað";
}

// Vikuyfirlit; samliggjandi dagar með sama tíma eru sameinaðir (mán–fim 16:00–01:00)
function hoursRows(bar) {
  const label = (t) => (t ? `${t[0]}–${t[1]}` : "lokað");
  const rows = [];
  DAY_ORDER.forEach((d) => {
    const l = label(bar.hours[d]);
    const last = rows[rows.length - 1];
    if (last && last.label === l) last.days.push(d);
    else rows.push({ label: l, days: [d] });
  });
  return rows.map((r) => {
    const a = SHORT_DAYS[r.days[0]];
    const b = SHORT_DAYS[r.days[r.days.length - 1]];
    return { days: r.days, text: `${r.days.length > 1 ? `${a}–${b}` : a} ${r.label}` };
  });
}

// Staðsetning notanda (aðeins í vafranum, hvergi send)
let userPos = null; // { lat, lng }
let sortMode = "price";

function distanceM(bar) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(bar.lat - userPos.lat);
  const dLng = rad(bar.lng - userPos.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(userPos.lat)) * Math.cos(rad(bar.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Fjarlægð í beinni línu, námunduð
function distText(bar) {
  if (!userPos) return "";
  const m = distanceM(bar);
  if (m < 1000) return `~${Math.round(m / 10) * 10} m`;
  return `~${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

// Leiðsögn í kortaforriti. Leitað er eftir nafni og heimilisfangi (ekki hnitum),
// því hnit sumra bara eru áætluð.
const mapsQuery = (bar) => encodeURIComponent(`${bar.name}, ${bar.address}, Reykjavík`);
const googleMapsUrl = (bar) => `https://www.google.com/maps/dir/?api=1&destination=${mapsQuery(bar)}&travelmode=walking`;
const appleMapsUrl = (bar) => `https://maps.apple.com/?daddr=${mapsQuery(bar)}&dirflg=w`;

// ---------- Kort (teiknað sjálft, engin utanaðkomandi tenging) ----------
// Götu- og strandgögn koma úr mapdata.js (OpenStreetMap). Hnit eru færð í
// metra frá miðju og teiknuð sem SVG.

const LAT0 = 64.1475;
const LNG0 = -21.935;
const M_PER_LNG = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const M_PER_LAT = 110574;

const project = ([lng, lat]) => [(lng - LNG0) * M_PER_LNG, -(lat - LAT0) * M_PER_LAT];

const SVG_NS = "http://www.w3.org/2000/svg";

function pathD(points, close) {
  const d = points.map((p, i) => {
    const [x, y] = project(p);
    return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return d.join("") + (close ? "Z" : "");
}

function svgPath(d, cls) {
  const p = document.createElementNS(SVG_NS, "path");
  p.setAttribute("d", d);
  p.setAttribute("class", cls);
  return p;
}

// Tengir strandlínubúta saman í samfellda línu.
function stitch(chains) {
  const key = (p) => p.join(",");
  const byStart = new Map(chains.map((c, i) => [key(c[0]), i]));
  const endKeys = new Set(chains.map((c) => key(c[c.length - 1])));
  const used = new Set();
  const out = [];
  const walk = (i) => {
    let line = chains[i].slice();
    used.add(i);
    for (;;) {
      const n = byStart.get(key(line[line.length - 1]));
      if (n === undefined || used.has(n)) break;
      used.add(n);
      line = line.concat(chains[n].slice(1));
    }
    return line;
  };
  chains.forEach((c, i) => { if (!used.has(i) && !endKeys.has(key(c[0]))) out.push(walk(i)); });
  chains.forEach((c, i) => { if (!used.has(i)) out.push(walk(i)); });
  return out;
}

const mapEl = document.getElementById("map");

const svg = document.createElementNS(SVG_NS, "svg");
svg.setAttribute("class", "map-svg");
const world = document.createElementNS(SVG_NS, "g");
svg.append(world);
mapEl.append(svg);

// Land: strandlínan hefur land vinstra megin (OSM-regla), svo við lokum
// línunni langt út fyrir sýnilega svæðið, landmegin.
const FAR = 30000;
stitch(MAPDATA.coast).forEach((line) => {
  const first = line[0];
  const last = line[line.length - 1];
  const closed = first[0] === last[0] && first[1] === last[1];
  if (closed) {
    world.append(svgPath(pathD(line, true), "land"));
    return;
  }
  const pts = line.map(project);
  const [sx, sy] = pts[0];
  const [ex, ey] = pts[pts.length - 1];
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("")
    + `L${ex - FAR} ${ey}L${ex - FAR} ${FAR}L${sx + FAR} ${FAR}L${sx + FAR} ${sy}Z`;
  world.append(svgPath(d, "land"));
});

MAPDATA.parks.forEach((p) => world.append(svgPath(pathD(p, true), "park")));
MAPDATA.water.forEach((p) => world.append(svgPath(pathD(p, true), "lake")));

MAPDATA.roads.minor.forEach((r) => world.append(svgPath(pathD(r), "road minor-case")));
MAPDATA.roads.walk.forEach((r) => world.append(svgPath(pathD(r), "road walk-case")));
MAPDATA.roads.major.forEach((r) => world.append(svgPath(pathD(r), "road major-case")));
MAPDATA.roads.minor.forEach((r) => world.append(svgPath(pathD(r), "road minor")));
MAPDATA.roads.walk.forEach((r) => world.append(svgPath(pathD(r), "road walk")));
MAPDATA.roads.major.forEach((r) => world.append(svgPath(pathD(r), "road major")));

MAPDATA.coast.forEach((c) => world.append(svgPath(pathD(c), "coast")));

// Yfirborð fyrir merki, kennileiti og sprettglugga
const overlay = document.createElement("div");
overlay.className = "overlay";
mapEl.append(overlay);

const view = { cx: 0, cy: 0, s: 0.6 };
const items = []; // { el, x, y, offset }

function addItem(el, lng, lat) {
  const [x, y] = project([lng, lat]);
  overlay.append(el);
  const item = { el, x, y };
  items.push(item);
  return item;
}

const LANDMARKS = [
  { name: "Harpa", lat: 64.1503, lng: -21.9327 },
  { name: "Hallgrímskirkja", lat: 64.1417, lng: -21.9266 },
  { name: "Hlemmur", lat: 64.1429, lng: -21.9144 },
  { name: "Alþingi", lat: 64.1477, lng: -21.9391 },
];
LANDMARKS.forEach((l) => {
  const el = document.createElement("div");
  el.className = "landmark";
  el.textContent = l.name;
  addItem(el, l.lng, l.lat);
});

// Götuheiti, fleiri kennileiti, hótel og Tjörnin (labels.js). minS = minnsta
// þysjun þar sem merkið sést, svo kortið verði ekki ofhlaðið þegar það er langt úti.
const STREET_MIN_S = { 1: 0.25, 2: 0.36, 3: 0.8 };
const LANDMARK_MIN_S = { 1: 0.25, 2: 0.36, 3: 0.8 };
function addLabel(text, cls, lng, lat, minS, rot) {
  const el = document.createElement("div");
  el.className = cls;
  el.textContent = text;
  const item = addItem(el, lng, lat);
  item.minS = minS;
  item.rot = rot || 0;
}
MAPLABELS.streets.forEach(([name, lng, lat, dx, dy, imp]) => {
  // Stefna götunnar á skjá, snúið svo textinn sé alltaf læsilegur (ekki á hvolfi)
  let ang = (Math.atan2(-dy * M_PER_LAT, dx * M_PER_LNG) * 180) / Math.PI;
  if (ang > 90) ang -= 180;
  if (ang < -90) ang += 180;
  addLabel(name, "street-label", lng, lat, STREET_MIN_S[imp], ang);
});
MAPLABELS.landmarks.forEach(([name, lng, lat, imp]) => addLabel(name, "landmark", lng, lat, LANDMARK_MIN_S[imp]));
MAPLABELS.hotels.forEach(([name, lng, lat]) => addLabel(name, "hotel-label", lng, lat, 0.36));
MAPLABELS.water.forEach(([name, lng, lat]) => addLabel(name, "water-label", lng, lat, 0.25));

let selected = null;
const popup = document.createElement("div");
popup.className = "popup";
popup.hidden = true;
const popupItem = { el: popup, x: 0, y: 0 };
items.push(popupItem);
overlay.append(popup);

// render() er sameinað við næsta teikniramma (requestAnimationFrame) svo mörg
// atburðakall á sama ramma (draga, þysja) teikni aðeins einu sinni. Það dregur úr flökti.
let renderQueued = false;
function render() {
  if (renderQueued) return;
  renderQueued = true;
  markMoving();
  requestAnimationFrame(() => {
    renderQueued = false;
    renderNow();
  });
}
let lastZ = 0;
let lastPin = 0;
// Á meðan kortið er á hreyfingu eru smáar götur og textaskuggar faldir (class "moving")
// svo síminn þurfi að teikna miklu minna á hverjum ramma. Þær birtast aftur 150 ms eftir hreyfingu.
let movingTimer = 0;
function markMoving() {
  mapEl.classList.add("moving");
  clearTimeout(movingTimer);
  movingTimer = setTimeout(() => mapEl.classList.remove("moving"), 150);
}
// ---------- Þyrping merkja ----------
// Merki sem eru of nálægt hvert öðru á skjánum sameinast í eitt merki með fjölda
// (ódýrasti barinn ræður lit). Smellur þysjar inn. Þegar kortið er mikið þysjað (CLUSTER_OFF_S)
// eru engar þyrpingar, en merki á sömu hnitum eru dreifð í lítinn hring svo hægt sé að velja þau.
const CLUSTER_OFF_S = 3.2;
const clusterEls = []; // endurnýtt merki fyrir þyrpingar
function clusterEl(i) {
  if (!clusterEls[i]) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "price-pin cluster-pin";
    el.style.display = "none";
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const c = el._cluster;
      if (!c) return;
      const xs = c.members.map((b) => pinOf.get(b).item.x);
      const ys = c.members.map((b) => pinOf.get(b).item.y);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const fit = Math.min((mapEl.clientWidth - 140) / Math.max(maxX - minX, 1), (mapEl.clientHeight - 200) / Math.max(maxY - minY, 1));
      const target = clamp(Math.max(fit, view.s * 1.7), view.s * 1.7, MAX_S);
      flyTo({ cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, s: target });
    });
    overlay.append(el);
    clusterEls[i] = el;
  }
  return clusterEls[i];
}
function layoutPins(tx, ty) {
  const order = typeof sorted !== "undefined" && sorted.length ? sorted : bars;
  const R = 44 * (parseFloat(overlay.style.getPropertyValue("--pin")) || 1);
  const pos = new Map();
  const live = [];
  order.forEach((bar) => {
    const pin = pinOf.get(bar);
    if (!pin) return;
    pin.item.dx = 0;
    pin.item.dy = 0;
    pin.button.classList.remove("clustered");
    if (pin.button.hidden) return;
    pos.set(bar, [pin.item.x * view.s + tx, pin.item.y * view.s + ty]);
    live.push(bar);
  });
  let used = 0;
  if (view.s < CLUSTER_OFF_S) {
    const taken = new Set();
    live.forEach((bar) => {
      if (taken.has(bar)) return;
      taken.add(bar);
      if (bar === selected) return;
      const [ax, ay] = pos.get(bar);
      const members = [bar];
      live.forEach((other) => {
        if (taken.has(other) || other === selected) return;
        const [bx, by] = pos.get(other);
        if (Math.hypot(ax - bx, ay - by) < R) {
          taken.add(other);
          members.push(other);
        }
      });
      if (members.length < 2) return;
      let cx = 0, cy = 0;
      members.forEach((m) => {
        cx += pos.get(m)[0];
        cy += pos.get(m)[1];
        pinOf.get(m).button.classList.add("clustered");
      });
      cx /= members.length;
      cy /= members.length;
      const el = clusterEl(used++);
      el._cluster = { members };
      const cheapest = members.find((m) => states.get(m).price != null) || bar;
      el.style.setProperty("--cl", `var(--${colorOf(cheapest, states.get(cheapest))})`);
      el.textContent = String(members.length);
      el.title = `${members.length} staðir`;
      el.style.display = "";
      el.style.zIndex = "900";
      el.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
    });
  } else {
    // Mikil þysjun: dreifa merkjum sem liggja nánast á sama stað
    const done = new Set();
    live.forEach((bar) => {
      if (done.has(bar)) return;
      const [ax, ay] = pos.get(bar);
      const group = live.filter((o) => !done.has(o) && Math.hypot(ax - pos.get(o)[0], ay - pos.get(o)[1]) < 10);
      group.forEach((o) => done.add(o));
      if (group.length < 2) return;
      group.forEach((o, i) => {
        const ang = (i / group.length) * Math.PI * 2 - Math.PI / 2;
        const item = pinOf.get(o).item;
        item.dx = Math.cos(ang) * 24;
        item.dy = Math.sin(ang) * 24;
      });
    });
  }
  for (let i = used; i < clusterEls.length; i++) clusterEls[i].style.display = "none";
}

function renderNow() {
  const w = mapEl.clientWidth;
  const h = mapEl.clientHeight;
  const tx = w / 2 - view.cx * view.s;
  const ty = h / 2 - view.cy * view.s;
  world.setAttribute("transform", `translate(${tx} ${ty}) scale(${view.s})`);
  // Strikabreidd og stærð merkja breytast aðeins þegar þysjun hefur breyst að ráði
  // (annars endurreiknast stíll allra lína og merkja á hverjum ramma).
  const z = clamp(Math.sqrt(view.s / 0.6), 0.8, 3.5);
  if (Math.abs(z - lastZ) >= 0.05) {
    lastZ = z;
    svg.style.setProperty("--z", z.toFixed(2));
  }
  const pin = clamp(0.8 + 0.2 * ((view.s - 0.3) / 0.7), 0.8, 1);
  if (Math.abs(pin - lastPin) >= 0.04) {
    lastPin = pin;
    overlay.style.setProperty("--pin", pin.toFixed(2));
  }
  layoutPins(tx, ty);
  items.forEach((it) => {
    if (it.minS) {
      const show = view.s >= it.minS;
      if (show === !!it.hidden) {
        it.hidden = !show;
        it.el.style.display = show ? "" : "none";
      }
      if (!show) return;
    }
    it.el.style.transform = `translate(${(it.x * view.s + tx + (it.dx || 0)).toFixed(1)}px, ${(it.y * view.s + ty + (it.dy || 0)).toFixed(1)}px)${it.rot ? ` rotate(${it.rot.toFixed(1)}deg)` : ""}`;
  });
}

const ICON_X = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

const ISSUES_URL ="https://github.com/Oliver-lota/ai-website/issues/new";
function reportUrl(bar) {
  const body = [
    `Bar: ${bar.name} (${bar.address || "heimilisfang vantar"})`,
    "",
    "Hvað er rangt? (verð, happy hour, opnunartími, lokaður …)",
    "",
    "Rétt gildi og heimild (vefslóð, mynd eða „ég sá það á staðnum“, og dagsetning):",
    "",
  ].join("\n");
  return `${ISSUES_URL}?title=${encodeURIComponent(`Leiðrétting: ${bar.name}`)}&body=${encodeURIComponent(body)}`;
}

function popupContent(bar) {
  const st = states.get(bar);
  popup.replaceChildren();
  const now = icelandNow();
  const os = openStatus(bar, now);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const mk = (parent) => (text, cls) => {
    if (!text) return;
    parent.append(el("div", cls, text));
  };

  // Haus: nafn og heimilisfang, lokunarhnappur
  const close = el("button", "popup-close");
  close.type = "button";
  close.setAttribute("aria-label", "Loka");
  close.innerHTML = ICON_X; // fastur SVG-texti, ekkert úr gögnum
  close.addEventListener("click", () => select(null));
  const head = el("div", "pop-head");
  head.append(el("h3", null, bar.name), el("div", "pop-addr", bar.address));
  popup.append(close, head);

  // Verð: stórt merki í sama lit og á kortinu, og flipar um stöðu
  const top = el("div", "pop-price");
  const colour = colorOf(bar, st);
  const big = el("div", `pop-big ${colour}`, st.price != null ? fmt(st.price) : "Verð óþekkt");
  if (st.price != null) big.append(el("small", null, "kr."));
  const tags = el("div", "pop-tags");
  tags.append(el("span", st.kind === "happy" ? "tag tag-hh" : "tag",
    st.kind === "happy" ? `Happy hour núna, til ${st.until}` : st.kind === "regular" ? "Venjulegt verð" : "Ekki happy hour"));
  const vchipP = verifiedChip(bar, st);
  if (vchipP) tags.append(el("span", `tag ${vchipP.tag}`, vchipP.text));
  top.append(big, tags);
  popup.append(top);

  // Aðalatriði sem töfluraðir: bjór, hálfur lítri, happy hour, opnunartími
  const facts = el("dl", "pop-facts");
  const fact = (label, value, cls) => {
    if (!value) return;
    facts.append(el("dt", null, label), el("dd", cls, value));
  };
  if (st.price != null) {
    fact("Bjór", [bar.beer, sizeText(bar)].filter(Boolean).join(" · "));
    fact("Á 0,5 l", `≈ ${fmt(perLiter(bar, st) / 2)} kr.`);
  }
  const hhText = bar.hh || (bar.happy || []).map((w) => `${w.days ? w.days.map((d) => SHORT_DAYS[d]).join("/") + " " : ""}${w.from}–${w.to}${w.price != null ? ` (${fmt(w.price)} kr.)` : ""}`).join(", ");
  fact("Happy hour", hhText || "Ekki skráð", hhText ? null : "muted");
  if (os) {
    const today = hoursRows(bar).find((r) => r.days.includes(now.dow));
    fact("Opið", `${openShort(os)}${today ? ` · ${today.text}` : ""}`, os.open ? "open-now" : "closed-now");
  } else {
    fact("Opið", "Opnunartími ekki skráður", "muted");
  }
  if (userPos) fact("Fjarlægð", `${distText(bar)} (bein lína)`);
  popup.append(facts);

  // Allt annað er enn skráð en er falið undir „Nánar“
  const more = document.createElement("details");
  more.className = "pop-more";
  const sum = document.createElement("summary");
  sum.textContent = "Nánar";
  more.append(sum);
  const add2 = mk(more);
  if (st.kind === "typical") {
    add2(`Venjulegt verð þessa bars er óþekkt. Dæmigert verð í Reykjavík: ~${fmt(TYPICAL_REGULAR.min)}–${fmt(TYPICAL_REGULAR.max)} kr.`, "upd");
  }
  if (st.price != null) add2(`~${fmt(perLiter(bar, st))} kr. á lítra`);
  if (st.kind !== "happy") {
    const next = nextHappyToday(bar, now);
    if (next && next.price != null) {
      add2(`Happy hour í dag kl. ${next.from}–${next.to}: ${fmt(next.price)} kr. (byrjar ${inText(toMin(next.from) - now.min)})`, "hh");
    }
  }
  add2(bar.note, "upd");
  const age = priceAge(bar);
  if (age) {
    add2(`Heimild: ${bar.source}, ${bar.updated} (staðfest ${age.text}${age.old ? " – gamalt verð" : ""})`, age.old ? "upd old" : "upd");
  } else {
    add2("Engin staðfest verð enn", "upd");
  }
  if (os) {
    const table = document.createElement("div");
    table.className = "hours";
    hoursRows(bar).forEach((r) => {
      const d = document.createElement("div");
      if (r.days.includes(now.dow)) d.className = "today";
      d.textContent = r.text;
      table.append(d);
    });
    more.append(table);
    if (bar.hoursSource) add2(`Opnunartími: ${bar.hoursSource}${bar.hoursUpdated ? `, ${bar.hoursUpdated}` : ""}`, "upd");
    add2(bar.hoursNote, "upd");
  }
  // Ábending: opnar nýtt GitHub issue með nafni barsins útfylltu (aðeins við smell, ekkert sent sjálfkrafa)
  const report = document.createElement("a");
  report.className = "report-link";
  report.href = reportUrl(bar);
  report.target = "_blank";
  report.rel = "noopener noreferrer";
  report.textContent = "Rangt verð eða tími? Láttu vita";
  more.append(report);
  more.addEventListener("toggle", () => placePopup());

  const links = document.createElement("div");
  links.className = "map-links";
  // Fastur SVG-texti (ekkert úr gögnum): kortanál fyrir Google, ör fyrir Apple
  const ICONS = {
    google: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#ea4335" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>',
    apple: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#1f6feb" d="M3 11.5 21 3l-8.5 18-2.2-7.3z"/></svg>',
  };
  [["google", "Google Maps", googleMapsUrl(bar)], ["apple", "Apple Maps", appleMapsUrl(bar)]].forEach(([key, label, url]) => {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.className = `map-btn ${key}`;
    a.insertAdjacentHTML("afterbegin", ICONS[key]);
    const text = document.createElement("span");
    text.textContent = label;
    a.append(text);
    links.append(a);
  });
  popup.append(links, more);
}

// Sprettglugginn er festur fyrir ofan merkið; hæðin fer eftir efninu.
function placePopup() {
  if (popup.hidden) return;
  const pinY = popupItem.y * view.s + mapEl.clientHeight / 2 - view.cy * view.s;
  popup.style.maxHeight = "none";
  const need = popup.offsetHeight + 18;
  const below = pinY < need && mapEl.clientHeight - pinY >= pinY;
  // Ef efnið kemst ekki fyrir fær glugginn skrunstiku í stað þess að skerast af.
  const room = Math.max(120, (below ? mapEl.clientHeight - pinY : pinY) - 26);
  popup.style.maxHeight = `${room}px`;
  const h = Math.min(popup.offsetHeight, room);
  popup.style.marginTop = below ? "18px" : `${-(h + 18)}px`;
  // Halda spjaldinu innan kortsins lárétt (á tölvu; í síma er það fest neðst)
  const pinX = popupItem.x * view.s + mapEl.clientWidth / 2 - view.cx * view.s;
  const width = popup.offsetWidth;
  const left = Math.min(Math.max(pinX - width / 2, 8), mapEl.clientWidth - width - 8);
  popup.style.marginLeft = `${(left - pinX).toFixed(1)}px`;
}

const pinOf = new Map(); // bar -> { button, item }

function select(bar) {
  if (selected) pinOf.get(selected).button.classList.remove("selected");
  selected = bar;
  layoutEl.classList.toggle("has-popup", !!bar);
  // Valin röð í listanum er auðkennd; á tölvu er skrunað að henni
  listEl.querySelectorAll(".bar-item.is-selected").forEach((row) => row.classList.remove("is-selected"));
  if (bar) {
    const row = listEl.querySelector(`.bar-item[data-bar="${bars.indexOf(bar)}"]`);
    if (row) {
      row.classList.add("is-selected");
      if (!isPhone()) row.scrollIntoView({ block: "nearest" });
    }
  }
  if (!bar) {
    popup.hidden = true;
    return;
  }
  // Í síma: loka listanum svo kortið og spjaldið sjáist
  if (isPhone()) setSheet("closed");
  const pin = pinOf.get(bar);
  pin.button.classList.add("selected");
  popupContent(bar);
  popupItem.x = pin.item.x;
  popupItem.y = pin.item.y;
  // Í síma er spjaldið neðst á kortinu; færa kortið svo merkið sé ofar.
  const h = mapEl.clientHeight;
  const pinY = pin.item.y * view.s + h / 2 - view.cy * view.s;
  if (isPhone()) {
    if (pinY > h * 0.4) view.cy += (pinY - h * 0.22) / view.s;
  } else {
    // Á tölvu er spjaldið fyrir ofan merkið: færa kortið svo spjaldið komist fyrir
    popup.hidden = false;
    popup.style.maxHeight = "none";
    const want = Math.min(h - 48, popup.offsetHeight + 40);
    if (pinY < want) view.cy -= (want - pinY) / view.s;
    const w = mapEl.clientWidth;
    const pinX = pin.item.x * view.s + w / 2 - view.cx * view.s;
    const half = popup.offsetWidth / 2 + 16;
    if (pinX < half) view.cx -= (half - pinX) / view.s;
    else if (pinX > w - half) view.cx += (pinX - (w - half)) / view.s;
  }
  popup.hidden = false;
  placePopup();
  render();
}

// Merki fyrir hvern bar
bars.forEach((bar) => {
  const button = document.createElement("button");
  button.type = "button";
  button.title = bar.name;
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    // select() getur fært kortið svo spjaldið sjáist; sú hreyfing er gerð mjúklega
    const from = { cx: view.cx, cy: view.cy, s: view.s };
    select(bar);
    const to = { cx: view.cx, cy: view.cy, s: view.s };
    Object.assign(view, from);
    flyTo(to);
  });
  const item = addItem(button, bar.lng, bar.lat);
  pinOf.set(bar, { button, item });
});

const listEl = document.getElementById("list");
const hhCountEl = document.getElementById("hh-count");

// Uppfærir verð, merki, lista og sprettglugga miðað við tímann núna.
function refresh() {
  const now = icelandNow();
  bars.forEach((bar) => states.set(bar, priceNow(bar, now)));

  // Ódýrastir efst; áætluð verð síðast (í stafrófsröð).
  sorted = bars.slice().sort((a, b) => {
    const sa = states.get(a);
    const sb = states.get(b);
    const ta = sa.kind === "typical";
    const tb = sb.kind === "typical";
    if (ta !== tb) return ta ? 1 : -1;
    if (ta) return a.name.localeCompare(b.name, "is");
    return perLiter(a, sa) - perLiter(b, sb);
  });
  if (sortMode === "dist" && userPos) sorted.sort((a, b) => distanceM(a) - distanceM(b));

  const visible = sorted.filter(matches);
  if (selected && !matches(selected)) select(null);

  sorted.forEach((bar, rank) => {
    const st = states.get(bar);
    const { button } = pinOf.get(bar);
    button.hidden = !matches(bar);
    const os = openStatus(bar, now);
    button.className = `price-pin ${colorOf(bar, st)}${st.kind === "happy" ? " happy" : ""}${bar === selected ? " selected" : ""}${os && !os.open ? " closed" : ""}`;
    button.textContent = pinText(st);
    if (st.price != null) {
      const kr = document.createElement("small");
      kr.textContent = "kr";
      button.appendChild(kr);
    }
    button.style.zIndex = String(bars.length - rank);
  });

  const makeRow = (bar) => {
    const st = states.get(bar);
    const row = document.createElement("button");
    row.type = "button";
    row.className = `bar-item${bar === selected ? " is-selected" : ""}`;
    row.dataset.bar = String(bars.indexOf(bar));

    const os = openStatus(bar, now);
    const colour = colorOf(bar, st);
    const span = (cls, text) => {
      const node = document.createElement("span");
      if (cls) node.className = cls;
      if (text != null) node.textContent = text;
      return node;
    };

    // Verðmerki til vinstri (sami litur og á kortinu; gylltur hringur = happy hour)
    const pill = span(`row-pin ${colour}${st.kind === "happy" ? " happy" : ""}${os && !os.open ? " closed" : ""}`, pinText(st));
    if (st.price != null) {
      const kr = document.createElement("small");
      kr.textContent = "kr";
      pill.append(kr);
    }

    // Texti: nafn, heimilisfang; staða (opið, happy hour); smáa letrið (hálfur lítri, staðfest)
    const mid = span("row-main");
    mid.append(span("name", bar.name), span("meta", userPos ? `${bar.address} · ${distText(bar)}` : bar.address));

    const status = span("row-status");
    if (os) status.append(span(`open-state ${os.open ? "is-open" : "is-closed"}`, openShort(os)));
    if (st.kind === "happy") {
      status.append(span("tag tag-hh", `Happy hour til ${st.until}`));
    } else {
      const next = nextHappyToday(bar, now);
      if (next && next.price != null) status.append(span("tag tag-soon", `Happy hour ${inText(toMin(next.from) - now.min)}`));
    }
    if (status.childNodes.length) mid.append(status);

    const fine = span("row-fine");
    if (st.price != null) {
      fine.append(span(null, `≈ ${fmt(perLiter(bar, st) / 2)} kr. á 0,5 l`));
    } else {
      fine.append(span(null, `Verð óþekkt · dæmigert ${fmt(TYPICAL_REGULAR.min)}–${fmt(TYPICAL_REGULAR.max)} kr.`));
    }
    const vchip = verifiedChip(bar, st);
    if (vchip) fine.append(span(vchip.cls, vchip.short));
    mid.append(fine);

    row.append(pill, mid);
    row.addEventListener("click", () => {
      const [x, y] = project([bar.lng, bar.lat]);
      const from = { cx: view.cx, cy: view.cy, s: view.s };
      view.cx = x;
      view.cy = y;
      view.s = Math.max(view.s, 1.2);
      select(bar); // getur fært kortið aðeins (síma) og opnar spjaldið
      const to = { cx: view.cx, cy: view.cy, s: view.s };
      Object.assign(view, from);
      flyTo(to);
    });
    return row;
  };
  const rows = visible.map(makeRow);
  if (!rows.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    const msg = document.createElement("div");
    msg.className = "empty-msg";
    const anyFilter = filters.hh || filters.open || filters.cheap || hideClosed || query;
    msg.textContent = anyFilter ? "Enginn bar fannst með þessum síum eða leit." : "Enginn bar fannst.";
    empty.append(msg);
    if (anyFilter) {
      const reset = document.createElement("button");
      reset.type = "button";
      reset.className = "empty-btn";
      reset.textContent = "Slökkva á síum og leit";
      reset.addEventListener("click", resetFilters);
      empty.append(reset);
    }
    const suggestions = sorted.filter((candidate) => {
      const os = openStatus(candidate, now);
      return states.get(candidate).price != null && os && os.open;
    }).slice(0, 3);
    if (suggestions.length) {
      const sub = document.createElement("div");
      sub.className = "empty-sub";
      sub.textContent = timeOverride ? "Ódýrustu opnu staðirnir á þessum tíma:" : "Ódýrustu opnu staðirnir núna:";
      empty.append(sub);
      suggestions.forEach((candidate) => empty.append(makeRow(candidate)));
    }
    rows.push(empty);
  }
  listEl.replaceChildren(...rows);

  // Fyrirsögn lista: fjöldi staða sem sjást og hve margir eru á happy hour (núna eða á völdum tíma)
  const n = bars.filter((b) => states.get(b).kind === "happy").length;
  const hh = String(Math.floor(now.min / 60)).padStart(2, "0");
  const mm = String(now.min % 60).padStart(2, "0");
  const shown = visible.length;
  const one = (k) => k % 10 === 1 && k % 100 !== 11; // íslenska: 1, 21, 31 … eru eintala
  const when = timeOverride ? ` kl. ${hh}:${mm}` : " núna";
  hhCountEl.textContent = `${shown} ${one(shown) ? "staður" : "staðir"} · ${n ? n : "enginn"} á happy hour${when}`;

  if (selected) {
    popupContent(selected);
    placePopup();
  }
}

// ---------- Símaútlit ----------
// Á mjóum skjá er kortið efst og listinn neðri „skúffa“ með þremur stærðum.
const phoneQuery = window.matchMedia("(max-width: 720px)");
function isPhone() {
  return phoneQuery.matches;
}
const layoutEl = document.getElementById("layout");
const sheetEl = document.getElementById('sheet');
const sheetHead = document.getElementById('sheet-head');
const toolbarEl = document.querySelector('.toolbar');
function setSheet(name) {
  layoutEl.dataset.sheet = name;
  requestAnimationFrame(() => {
    if (selected) placePopup();
  });
}
// Leitarstikan er alltaf efst í hliðarlistanum (tölva) eða skúffunni (sími), sjá index.html.
document.getElementById('open-sheet').addEventListener('click', () => setSheet('half'));
document.getElementById('sheet-close').addEventListener('click', () => setSheet('closed'));

// Skúffan er dregin með handfanginu og smellur á lokað, hálft eða fullt.
let sheetDrag = null;
sheetHead.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.sheet-close')) return;
  try { sheetHead.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  sheetDrag = { y: e.clientY, h: sheetEl.offsetHeight, last: e.clientY, lastT: performance.now(), v: 0, moved: 0 };
  sheetEl.classList.add('dragging');
});
sheetHead.addEventListener('pointermove', (e) => {
  if (!sheetDrag) return;
  const now = performance.now();
  sheetDrag.v = (e.clientY - sheetDrag.last) / Math.max(now - sheetDrag.lastT, 1); // px/ms, + = niður
  sheetDrag.last = e.clientY;
  sheetDrag.lastT = now;
  sheetDrag.moved = Math.max(sheetDrag.moved, Math.abs(e.clientY - sheetDrag.y));
  const max = layoutEl.clientHeight * 0.92;
  sheetEl.style.height = Math.min(max, Math.max(0, sheetDrag.h - (e.clientY - sheetDrag.y))) + 'px';
});
function endSheetDrag() {
  if (!sheetDrag) return;
  const d = sheetDrag;
  sheetDrag = null;
  const total = layoutEl.clientHeight;
  const h = sheetEl.offsetHeight;
  sheetEl.classList.remove('dragging');
  sheetEl.style.height = '';
  if (d.moved < 5) {
    setSheet(layoutEl.dataset.sheet === 'half' ? 'full' : 'half');
    return;
  }
  // Snöggt flikk ræður stefnunni, annars næsta staða
  const target = d.v > 0.6 ? (h > total * 0.6 ? 'half' : 'closed') : d.v < -0.6 ? 'full'
    : h < total * 0.25 ? 'closed' : h < total * 0.75 ? 'half' : 'full';
  setSheet(target);
}
sheetHead.addEventListener('pointerup', endSheetDrag);
sheetHead.addEventListener('pointercancel', endSheetDrag);
// Ljóst/dökkt útlit: ljóst er sjálfgefið; valið er geymt í vafranum (localStorage) ef það er leyft.
const themeToggle = document.getElementById("theme-toggle");
const themeColorMeta = document.getElementById("theme-color");
function applyMode(dark) {
  if (dark) document.documentElement.dataset.mode = "dark";
  else delete document.documentElement.dataset.mode;
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.setAttribute("aria-label", dark ? "Ljóst útlit" : "Dökkt útlit");
  themeColorMeta.content = dark ? "#131417" : "#ffffff";
}
applyMode(document.documentElement.dataset.mode === "dark");
themeToggle.addEventListener("click", () => {
  const dark = document.documentElement.dataset.mode !== "dark";
  applyMode(dark);
  try { localStorage.setItem("mode", dark ? "dark" : "light"); } catch (err) { /* geymsla ekki leyfð */ }
});

// „Um verðin“ er lítill fellgluggi í hausnum; smellur utan hans eða Esc lokar honum.
const noticeEl = document.getElementById("notice");
document.addEventListener("click", (e) => {
  if (noticeEl.open && !noticeEl.contains(e.target)) noticeEl.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (noticeEl.open) noticeEl.open = false;
  else if (selected) select(null);
});

// Leit, röðun og staðsetning
const searchEl = document.getElementById("search");
const sortEl = document.getElementById("sort");
const locateEl = document.getElementById("locate");
const locStatusEl = document.getElementById("loc-status");

const searchWrap = document.getElementById("search-wrap");
searchEl.addEventListener("input", () => {
  query = norm(searchEl.value.trim());
  searchWrap.classList.toggle("has-text", searchEl.value !== "");
  refresh();
});
// × hægra megin í leitarreitnum eyðir allri leitinni
document.getElementById("search-clear").addEventListener("click", () => {
  searchEl.value = "";
  searchEl.dispatchEvent(new Event("input"));
  searchEl.focus();
});
document.querySelectorAll("#filters .fchip[data-f]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const f = btn.dataset.f;
    filters[f] = !filters[f];
    btn.setAttribute("aria-pressed", String(filters[f]));
    refresh();
  });
});
// Slökkva á öllum síum og leit (notað í „enginn bar fannst“)
function resetFilters() {
  filters.hh = filters.open = filters.cheap = false;
  document.querySelectorAll("#filters .fchip[data-f]").forEach((btn) => btn.setAttribute("aria-pressed", "false"));
  hideClosed = false;
  document.getElementById("hide-closed").checked = false;
  searchEl.value = "";
  query = "";
  searchWrap.classList.remove("has-text");
  refresh();
}

// „Klukkan“: skoða verð og opnunartíma á völdum tíma (t.d. kl. 20:00 í kvöld)
const whenChip = document.getElementById("when-chip");
const whenPanel = document.getElementById("when");
const whenTime = document.getElementById("when-time");
const whenDay = document.getElementById("when-day");
function applyWhen() {
  const match = /^(\d{1,2}):(\d{2})$/.exec(whenTime.value);
  timeOverride = match ? { min: Number(match[1]) * 60 + Number(match[2]), dow: whenDay.value === "" ? null : Number(whenDay.value) } : null;
  const active = !!timeOverride;
  whenChip.setAttribute("aria-pressed", String(active));
  const banner = document.getElementById("when-banner");
  banner.hidden = !active;
  layoutEl.classList.toggle("has-when", active);
  if (active) {
    document.getElementById("when-banner-text").textContent = `Sýni verð kl. ${whenTime.value}${timeOverride.dow == null ? " í dag" : ` á ${DAY_NAMES_IS[timeOverride.dow]}`} (ekki núna)`;
  }
  document.getElementById("when-chip-label").textContent = active ? `${whenTime.value}${timeOverride.dow == null ? "" : " · " + DAY_NAMES_IS[timeOverride.dow].slice(0, 3)}` : "Annar tími";
  refresh();
}
whenChip.addEventListener("click", () => {
  whenPanel.hidden = !whenPanel.hidden;
  whenChip.setAttribute("aria-expanded", String(!whenPanel.hidden));
});
whenTime.addEventListener("input", applyWhen);
whenDay.addEventListener("change", applyWhen);
document.querySelectorAll(".when-quick [data-t]").forEach((btn) => {
  btn.addEventListener("click", () => {
    whenTime.value = btn.dataset.t;
    applyWhen();
  });
});
document.getElementById("when-banner-clear").addEventListener("click", () => {
  whenTime.value = "";
  whenDay.value = "";
  applyWhen();
});
document.getElementById("when-now").addEventListener("click", () => {
  whenTime.value = "";
  whenDay.value = "";
  applyWhen();
});
document.getElementById("hide-closed").addEventListener("change", (e) => {
  hideClosed = e.target.checked;
  refresh();
});
sortEl.addEventListener("change", () => {
  sortMode = sortEl.value;
  refresh();
});

let meItem = null;
locateEl.addEventListener("click", () => {
  if (!navigator.geolocation) {
    locStatusEl.textContent = "Vafrinn styður ekki staðsetningu.";
    return;
  }
  locStatusEl.textContent = "Næ í staðsetningu…";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      userPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (!meItem) {
        const el = document.createElement("div");
        el.className = "me-dot";
        el.title = "Þú ert hér";
        meItem = addItem(el, userPos.lng, userPos.lat);
      } else {
        [meItem.x, meItem.y] = project([userPos.lng, userPos.lat]);
      }
      const far = Math.min(...bars.map(distanceM)) > 5000;
      locStatusEl.textContent = far ? "Þú virðist vera langt frá miðbænum." : "Staðsetning fundin.";
      sortEl.querySelector('[value="dist"]').disabled = false;
      document.querySelector(".toolbar").classList.add("has-loc");
      sortMode = "dist";
      sortEl.value = "dist";
      refresh();
      render();
    },
    (err) => {
      locStatusEl.textContent = err.code === 1 ? "Leyfi vantar fyrir staðsetningu." : "Gat ekki sótt staðsetningu.";
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
});

refresh();
// Uppfæra á hverri mínútu (athugað á sekúndu fresti)
let lastMinute = icelandNow().min;
setInterval(() => {
  const m = icelandNow().min;
  if (m !== lastMinute) {
    lastMinute = m;
    refresh();
  }
}, 1000);

// Sýna alla bari í upphafi
function fitToBars() {
  const w = mapEl.clientWidth;
  const h = mapEl.clientHeight;
  const xs = bars.map((b) => project([b.lng, b.lat]));
  const minX = Math.min(...xs.map((p) => p[0]));
  const maxX = Math.max(...xs.map((p) => p[0]));
  const minY = Math.min(...xs.map((p) => p[1]));
  const maxY = Math.max(...xs.map((p) => p[1]));
  view.cx = (minX + maxX) / 2;
  view.cy = (minY + maxY) / 2;
  const sx = (w - 120) / Math.max(maxX - minX, 1);
  const sy = (h - 120) / Math.max(maxY - minY, 1);
  view.s = clamp(Math.min(sx, sy), MIN_S, MAX_S);
  renderNow();
}

const MIN_S = 0.2;
const MAX_S = 8;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Mjúk hreyfing kortsins að völdum bar (lokast ef notandi snertir kortið)
let flight = 0;
function flyTo(to) {
  const token = ++flight;
  const from = { cx: view.cx, cy: view.cy, s: view.s };
  const dist = Math.hypot((to.cx - from.cx) * from.s, (to.cy - from.cy) * from.s);
  if (dist < 2 && Math.abs(to.s - from.s) < 0.01) {
    Object.assign(view, to);
    renderNow();
    if (selected) placePopup();
    return;
  }
  const dur = clamp(250 + dist * 0.3, 300, 650);
  const t0 = performance.now();
  popup.style.visibility = "hidden";
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = (now) => {
    if (token !== flight) {
      popup.style.visibility = "";
      return;
    }
    const k = Math.min(1, (now - t0) / dur);
    const e = ease(k);
    view.cx = from.cx + (to.cx - from.cx) * e;
    view.cy = from.cy + (to.cy - from.cy) * e;
    view.s = from.s * Math.pow(to.s / from.s, e);
    renderNow();
    if (k < 1) {
      requestAnimationFrame(step);
    } else {
      popup.style.visibility = "";
      if (selected) placePopup();
    }
  };
  requestAnimationFrame(step);
}

function zoomAt(factor, px, py) {
  const w = mapEl.clientWidth;
  const h = mapEl.clientHeight;
  const wx = view.cx + (px - w / 2) / view.s;
  const wy = view.cy + (py - h / 2) / view.s;
  view.s = clamp(view.s * factor, MIN_S, MAX_S);
  view.cx = wx - (px - w / 2) / view.s;
  view.cy = wy - (py - h / 2) / view.s;
  render();
}

// Stjórntakkar
const controls = document.createElement("div");
controls.className = "zoom-controls";
[["+", 1.5, "Þysja inn"], ["−", 1 / 1.5, "Þysja út"]].forEach(([label, f, aria]) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.setAttribute("aria-label", aria);
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    zoomAt(f, mapEl.clientWidth / 2, mapEl.clientHeight / 2);
  });
  controls.append(b);
});
mapEl.append(controls);

const attribution = document.createElement("div");
attribution.className = "attribution";
attribution.textContent = "Kortagögn © OpenStreetMap-þátttakendur · v19";
mapEl.append(attribution);

// Draga til að færa kortið; tveir fingur þysja (síminn)
let drag = null;
const pointers = new Map(); // pointerId -> { x, y }
let pinch = null; // { dist }
const pinchDist = () => {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
const pinchMid = () => {
  const [a, b] = [...pointers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
// Ef annar fingurinn er á merki en hinn á kortinu á samt að þysja: allir fingur á kortinu
// eru skráðir (líka á merkjum) og smellur á merkið er felldur niður eftir þysjun.
let suppressClick = false;
mapEl.addEventListener("click", (e) => {
  if (suppressClick) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);
mapEl.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".popup, .zoom-controls, .map-ui")) return;
  flight++;
  const onPin = !!e.target.closest(".price-pin");
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    drag = null;
    suppressClick = true;
    pinch = { dist: Math.max(pinchDist(), 1), mid: pinchMid() };
    for (const id of pointers.keys()) {
      try { mapEl.setPointerCapture(id); } catch (err) { /* ignore */ }
    }
    return;
  }
  if (onPin) {
    // Fingur á merki: smellur opnar merkið, en ef fingurinn dregst >8 px færist kortið í staðinn
    drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId, fromPin: true, started: false };
    return;
  }
  try { mapEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
});
mapEl.addEventListener("pointermove", (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size === 2) {
    const d = Math.max(pinchDist(), 1);
    const mid = pinchMid();
    const r = mapEl.getBoundingClientRect();
    // Fingurnir færa líka kortið (pan) á meðan þeir þysja
    view.cx -= (mid.x - pinch.mid.x) / view.s;
    view.cy -= (mid.y - pinch.mid.y) / view.s;
    zoomAt(d / pinch.dist, mid.x - r.left, mid.y - r.top);
    pinch.dist = d;
    pinch.mid = mid;
    return;
  }
  if (!drag) return;
  if (drag.fromPin && !drag.started) {
    if (e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.started = true;
    suppressClick = true;
    try { mapEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  view.cx -= dx / view.s;
  view.cy -= dy / view.s;
  render();
});
mapEl.addEventListener("pointerup", (e) => {
  pointers.delete(e.pointerId);
  if (pointers.size === 0) setTimeout(() => { suppressClick = false; }, 60);
  if (pinch) {
    if (pointers.size < 2) pinch = null;
    drag = null;
    return;
  }
  if (drag && !drag.fromPin && drag.moved < 4) {
    select(null);
    // Í síma: smellur á kortið lokar opinni skúffu
    if (isPhone() && layoutEl.dataset.sheet !== "closed") setSheet("closed");
  }
  drag = null;
});
mapEl.addEventListener("pointercancel", (e) => {
  pointers.delete(e.pointerId);
  if (pointers.size === 0) setTimeout(() => { suppressClick = false; }, 60);
  if (pointers.size < 2) pinch = null;
  drag = null;
});

mapEl.addEventListener("wheel", (e) => {
  e.preventDefault();
  const r = mapEl.getBoundingClientRect();
  zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top);
}, { passive: false });

let fitted = false;
new ResizeObserver(() => {
  if (!mapEl.clientWidth) return;
  if (!fitted) {
    fitted = true;
    fitToBars();
  } else {
    render();
  }
}).observe(mapEl);
