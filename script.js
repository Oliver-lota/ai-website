// ---------- Klukka (Ísland) ----------
const TIMEZONE = "Atlantic/Reykjavik";

const timeFormat = new Intl.DateTimeFormat("is-IS", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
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

// Mörk fyrir verð á lítra (kr.)
const GREEN_BELOW = 3500;
const RED_FROM = 4500;

// Þúsundaskil með punkti, t.d. 1.290
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const perLiter = (bar) => (bar.price / bar.ml) * 1000;

function colorOf(bar) {
  const l = perLiter(bar);
  if (l < GREEN_BELOW) return "green";
  if (l < RED_FROM) return "yellow";
  return "red";
}

const bars = BARS.slice().sort((a, b) => perLiter(a) - perLiter(b));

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

let selected = null;
const popup = document.createElement("div");
popup.className = "popup";
popup.hidden = true;
const popupItem = { el: popup, x: 0, y: 0 };
items.push(popupItem);
overlay.append(popup);

function render() {
  const w = mapEl.clientWidth;
  const h = mapEl.clientHeight;
  const tx = w / 2 - view.cx * view.s;
  const ty = h / 2 - view.cy * view.s;
  world.setAttribute("transform", `translate(${tx} ${ty}) scale(${view.s})`);
  svg.style.setProperty("--z", clamp(Math.sqrt(view.s / 0.6), 0.8, 3.5).toFixed(2));
  items.forEach((it) => {
    it.el.style.transform = `translate(${(it.x * view.s + tx).toFixed(1)}px, ${(it.y * view.s + ty).toFixed(1)}px)`;
  });
}

function popupContent(bar) {
  popup.replaceChildren();
  const close = document.createElement("button");
  close.type = "button";
  close.className = "popup-close";
  close.setAttribute("aria-label", "Loka");
  close.textContent = "×";
  close.addEventListener("click", () => select(null));
  const h = document.createElement("h3");
  h.textContent = bar.name;
  const addr = document.createElement("div");
  addr.textContent = bar.address;
  const price = document.createElement("div");
  price.className = "big";
  price.textContent = `${fmt(bar.price)} kr.`;
  const detail = document.createElement("div");
  detail.textContent = `${bar.ml} ml · ${bar.beer} · ${fmt(perLiter(bar))} kr./l`;
  const upd = document.createElement("div");
  upd.className = "upd";
  upd.textContent = bar.updated ? `Staðfest: ${bar.updated}` : "Verð óstaðfest (dæmi)";
  popup.append(close, h, addr, price, detail, upd);
}

const pinOf = new Map(); // bar -> { button, item, listItem }

function select(bar) {
  if (selected) pinOf.get(selected).button.classList.remove("selected");
  selected = bar;
  if (!bar) {
    popup.hidden = true;
    return;
  }
  const pin = pinOf.get(bar);
  pin.button.classList.add("selected");
  popupContent(bar);
  popupItem.x = pin.item.x;
  popupItem.y = pin.item.y;
  popup.hidden = false;
  render();
}

// Merki fyrir hvern bar (ódýrastir efst)
bars.forEach((bar, rank) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `price-pin ${colorOf(bar)}`;
  button.title = bar.name;
  button.textContent = fmt(bar.price);
  button.style.zIndex = String(bars.length - rank);
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    select(bar);
  });
  const item = addItem(button, bar.lng, bar.lat);
  pinOf.set(bar, { button, item });
});

// Listi
const listEl = document.getElementById("list");
bars.forEach((bar) => {
  const color = colorOf(bar);
  const row = document.createElement("button");
  row.type = "button";
  row.className = "bar-item";

  const left = document.createElement("span");
  const name = document.createElement("span");
  name.className = "name";
  name.textContent = bar.name;
  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = `${bar.address} · ${bar.ml} ml`;
  left.append(name, document.createElement("br"), meta);

  const right = document.createElement("span");
  right.className = "price";
  right.style.color = `var(--${color})`;
  right.textContent = `${fmt(bar.price)} kr.`;
  const pl = document.createElement("span");
  pl.className = "per-l";
  pl.textContent = `${fmt(perLiter(bar))} kr./l`;
  right.append(pl);

  row.append(left, right);
  row.addEventListener("click", () => {
    const [x, y] = project([bar.lng, bar.lat]);
    view.cx = x;
    view.cy = y;
    view.s = Math.max(view.s, 1.2);
    select(bar);
  });
  listEl.append(row);
});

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
  render();
}

const MIN_S = 0.2;
const MAX_S = 8;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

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
attribution.textContent = "Kortagögn © OpenStreetMap-þátttakendur";
mapEl.append(attribution);

// Draga til að færa kortið
let drag = null;
mapEl.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".price-pin, .popup, .zoom-controls")) return;
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
  mapEl.setPointerCapture(e.pointerId);
});
mapEl.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  view.cx -= dx / view.s;
  view.cy -= dy / view.s;
  render();
});
mapEl.addEventListener("pointerup", () => {
  if (drag && drag.moved < 4) select(null);
  drag = null;
});
mapEl.addEventListener("pointercancel", () => { drag = null; });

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
