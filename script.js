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

const minutesEl = document.getElementById("minutes");

// Jólin hefjast kl. 18:00 á aðfangadag. Ísland er á UTC+0 allt árið,
// svo Date.UTC gefur réttan tíma.
function minutesToChristmas(now) {
  let target = Date.UTC(now.getUTCFullYear(), 11, 24, 18, 0, 0);
  if (now.getTime() >= target) {
    target = Date.UTC(now.getUTCFullYear() + 1, 11, 24, 18, 0, 0);
  }
  return Math.ceil((target - now.getTime()) / 60000);
}

// Þúsundaskil með punkti, t.d. 20.160
function formatNumber(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function tick() {
  const now = new Date();
  minutesEl.textContent = formatNumber(minutesToChristmas(now));
  timeEl.textContent = timeFormat.format(now);
  dateEl.textContent = formatDate(now);
}

tick();
setInterval(tick, 1000);
