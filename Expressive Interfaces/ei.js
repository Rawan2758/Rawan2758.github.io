// Prayer Times in Jerusalem
// The sky, the sun and the geometry all change with the time of day.

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id); // short helper

// ------------------------------------------------------------
// 1. DATA: the six states
// Colours are [r, g, b] arrays so one function can blend everything.
//   top/bottom = sky   sun = sun colour   ink = geometry colour
//   height = sun height (0 = horizon)     stars = star visibility
//   open = how many rings have bloomed    speed = spin     alpha = line strength
// ------------------------------------------------------------
const STATES = [
  { name: "Fajr", arabic: "الفجر", note: "The dawn prayer. It begins at first light, before the sun rises.",
    look: { top: [11, 16, 48], bottom: [43, 47, 107], sun: [201, 211, 255], ink: [201, 211, 255], height: -0.1, stars: 0.9, open: 0.15, speed: 0.00003, alpha: 0.35 } },
  { name: "Sunrise", arabic: "الشروق", note: "The moment the sun clears the horizon. It marks the end of the Fajr window.",
    look: { top: [106, 90, 154], bottom: [246, 179, 107], sun: [255, 227, 163], ink: [255, 241, 208], height: 0, stars: 0.1, open: 0.45, speed: 0.00008, alpha: 0.7 } },
  { name: "Dhuhr", arabic: "الظهر", note: "The midday prayer, prayed once the sun has passed its highest point.",
    look: { top: [142, 201, 240], bottom: [244, 251, 255], sun: [255, 253, 240], ink: [29, 78, 122], height: 1, stars: 0, open: 1, speed: 0.00025, alpha: 0.9 } },
  { name: "Asr", arabic: "العصر", note: "The afternoon prayer. Shadows are long and the light turns amber.",
    look: { top: [217, 154, 74], bottom: [243, 208, 138], sun: [255, 210, 122], ink: [122, 63, 18], height: 0.75, stars: 0, open: 1, speed: 0.00008, alpha: 0.8 } },
  { name: "Maghrib", arabic: "المغرب", note: "The sunset prayer. It begins as the sun goes below the horizon.",
    look: { top: [74, 42, 107], bottom: [224, 86, 63], sun: [255, 138, 92], ink: [255, 210, 176], height: 0, stars: 0.25, open: 0.6, speed: 0.00004, alpha: 0.5 } },
  { name: "Isha", arabic: "العشاء", note: "The night prayer, prayed after the evening twilight has faded.",
    look: { top: [4, 6, 15], bottom: [20, 26, 58], sun: [143, 160, 216], ink: [159, 179, 255], height: -0.1, stars: 1, open: 0.3, speed: 0.00002, alpha: 0.9 } },
];

// 2. TIME
// "time" is a number from 0 (Fajr) to 5 (Isha). 2.5 means halfway
// between Dhuhr and Asr. Dragging and live mode both just set "target".

let time = 2, target = 2;

// Blend two numbers, or two colour arrays, by k (0 = a, 1 = b).
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k);

// The look for the current moment: every setting blended between two states.
function getLook() {
  const i = Math.min(Math.floor(time), STATES.length - 2); // the state we're leaving
  const a = STATES[i].look, b = STATES[i + 1].look, k = time - i;
  const look = {};
  for (const key in a) look[key] = mix(a[key], b[key], k);
  return look;
}

// 3. CANVAS SIZE (responsive): redo the sizes whenever the window changes
// The horizon is where the sky meets the ground. The geometry is centred above it.

let W, H, horizon, cx, cy, size;
function resize() {
  W = canvas.width = innerWidth;
  H = canvas.height = innerHeight;
  horizon = H * 0.68; // where the sky meets the ground
  cx = W / 2; // centre of the geometry
  cy = H * 0.4;
  size = Math.min(W, H) * 0.3;
}
addEventListener("resize", resize);
resize();

// 4. DRAWING HELPERS

const css = (c, a = 1) => `rgba(${c.map(Math.round)}, ${a})`; // [r,g,b] -> CSS colour

function circle(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// An eight-pointed star: 16 points alternating between tip and notch.
function star(r) {
  ctx.beginPath();
  for (let p = 0; p < 16; p++) {
    const d = p % 2 ? r * 0.62 : r;
    const a = (p * Math.PI) / 8;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
}

const stars = Array.from({ length: 80 }, () => [Math.random(), Math.random(), 0.5 + Math.random()]);

// 5. ANIMATION LOOP

let rotation = 0, hold = 0, holding = false, last = 0, current = STATES[0];
let weather = { cloud: 0, wind: 0 };

function animate(now) {
  const dt = Math.min(now - last, 100) || 16; // ms since last frame
  last = now;
  time += (target - time) * 0.1; // ease toward where the user wants to be
  hold += ((holding ? 1 : 0) - hold) * 0.08; // ease the press effect in and out
  const L = getLook();

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, css(L.top));
  sky.addColorStop(1, css(L.bottom));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Stars (clouds hide them)
  ctx.fillStyle = css([255, 255, 255], L.stars * (1 - weather.cloud * 0.7));
  stars.forEach(([x, y, r]) => circle(x * W, y * horizon, r));

  // Sun: x follows time, y follows height
  const sx = W * (0.1 + (0.8 * time) / 5);
  const sy = horizon - L.height * H * 0.5;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.25);
  glow.addColorStop(0, css(L.sun, 0.55));
  glow.addColorStop(1, css(L.sun, 0));
  ctx.fillStyle = glow;
  circle(sx, sy, H * 0.25);
  ctx.fillStyle = css(L.sun);
  circle(sx, sy, H * 0.035);

  // Clouds: a grey veil over the sky
  ctx.fillStyle = `rgba(128, 128, 128, ${weather.cloud * 0.45})`;
  ctx.fillRect(0, 0, W, horizon);

  // Geometry: 4 rings, each a star rotated about the centre
  rotation += L.speed * (1 + Math.min(weather.wind, 40) / 20) * (1 - hold * 0.85) * dt; // wind speeds it up, hold slows it
  for (let i = 0; i < 4; i++) {
    const open = Math.max(0, Math.min(1, L.open * 4 - i)); // ring i blooms after ring i-1
    if (!open) continue;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation * (i % 2 ? -1 : 1) + (i * Math.PI) / 8); // neighbours spin opposite ways
    star(size * (0.3 + 0.2 * i) * (0.6 + 0.4 * open));
    ctx.fillStyle = css(L.ink, hold * 0.3 * open); // fills in while held
    ctx.fill();
    ctx.strokeStyle = css(L.ink, Math.min(1, L.alpha + hold * 0.4) * open);
    ctx.shadowColor = css(L.ink);
    ctx.shadowBlur = L.stars * 12; // outline glows at night
    ctx.stroke();
    ctx.restore();
  }

  // Ground
  ctx.fillStyle = css(L.bottom.map((v) => v * 0.22));
  ctx.fillRect(0, horizon, W, H - horizon);

  // Update the label when we cross into a new state
  const state = STATES[Math.round(time)];
  if (state !== current) {
    current = state;
    $("label").classList.add("fade");
    setTimeout(() => {
      $("state-name").textContent = state.name;
      $("arabic").textContent = state.arabic;
      $("label").classList.remove("fade");
      if (holding) showNote();
    }, 300);
  }
  requestAnimationFrame(animate);
}

// 6. INTERACTION: drag the sky, or press and hold the star

let dragging = false;

function drag(e) {
  target = Math.max(0, Math.min(5, (e.clientX / W) * 5)); // pointer x -> time
  setLive(false);
}

canvas.addEventListener("pointerdown", (e) => {
  $("hint").classList.add("hidden");
  if (Math.hypot(e.clientX - cx, e.clientY - cy) < size * 0.8) setHold(true); // pressed the geometry
  else { dragging = true; drag(e); } // pressed the sky
});
canvas.addEventListener("pointermove", (e) => dragging && drag(e));
addEventListener("pointerup", () => { dragging = false; setHold(false); });

function showNote() {
  $("reveal-title").textContent = `${current.name} · ${prayerTimes[current.name]}`;
  $("reveal-text").textContent = current.note;
}

function setHold(on) {
  holding = on;
  $("reveal").classList.toggle("visible", on); // the CSS transition does the fade
  if (on) {
    $("reveal").style.left = cx + "px";
    $("reveal").style.top = cy + "px";
    showNote();
  }
}

// 7. REAL DATA (async/await + fetch, like class 8)
// Aladhan -> prayer times.  Open-Meteo -> cloud cover and wind.
// If a request fails we keep sample values so the piece never breaks.

const LAT = 31.78, LON = 35.23; // Jerusalem
const prayerTimes = { Fajr: "05:10", Sunrise: "06:30", Dhuhr: "12:00", Asr: "15:30", Maghrib: "18:00", Isha: "19:30" };

async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

async function loadData() {
  try {
    const data = await getJSON(`https://api.aladhan.com/v1/timings?latitude=${LAT}&longitude=${LON}&method=3`); // method: check the Aladhan docs
    for (const name in prayerTimes) prayerTimes[name] = data.data.timings[name].slice(0, 5);
    $("source").textContent = "Prayer times: Aladhan";
  } catch (error) {
    console.error(error);
    $("source").textContent = "Sample prayer times";
  }
  try {
    const data = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=cloud_cover,wind_speed_10m`);
    weather = { cloud: data.current.cloud_cover / 100, wind: data.current.wind_speed_10m };
    $("weather").textContent = `Cloud ${data.current.cloud_cover}% · Wind ${weather.wind} km/h`;
  } catch (error) {
    console.error(error);
    $("weather").textContent = "Weather unavailable";
  }
}

// 8. LIVE MODE: turn "now in Jerusalem" into a time from 0 to 5

let live = false;

const jerusalemTime = () =>
  new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" }); // "14:32"

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":");
  return (h % 24) * 60 + Number(m);
};

function liveTime() {
  const now = toMinutes(jerusalemTime());
  const marks = STATES.map((s) => toMinutes(prayerTimes[s.name]));
  if (now <= marks[0]) return 0; // before Fajr
  for (let i = 0; i < 5; i++) {
    if (now < marks[i + 1]) return i + (now - marks[i]) / (marks[i + 1] - marks[i]); // between two prayers
  }
  return 5; // after Isha
}

function tick() {
  $("clock").textContent = "Jerusalem " + jerusalemTime();
  if (live) target = liveTime();
}

function setLive(on) {
  live = on;
  $("live-btn").textContent = on ? "Following the real time" : "Return to now";
  tick();
}

$("live-btn").addEventListener("click", () => setLive(true));

// 9. AUDIO: browsers block autoplay, so the visitor presses a button

const audio = new Audio("recording.mp3");

$("audio-btn").addEventListener("click", () => {
  if (audio.paused) audio.play().catch(console.error);
  else audio.pause();
});
["play", "pause", "ended"].forEach((e) =>
  audio.addEventListener(e, () => ($("audio-btn").textContent = audio.paused ? "Play recording" : "Pause"))
);

// GO

requestAnimationFrame(animate);
loadData().then(() => setLive(true)); // fetch the data, then glide to the real time
setInterval(tick, 30 * 1000); // keep the clock and sun current