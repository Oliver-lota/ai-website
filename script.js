const TIMEZONE = "Atlantic/Reykjavik";

const timeFormat = new Intl.DateTimeFormat("is-IS", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const dateFormat = new Intl.DateTimeFormat("is-IS", {
  timeZone: TIMEZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const timeEl = document.getElementById("time");
const dateEl = document.getElementById("date");

function tick() {
  const now = new Date();
  timeEl.textContent = timeFormat.format(now);
  dateEl.textContent = dateFormat.format(now);
}

tick();
setInterval(tick, 1000);
