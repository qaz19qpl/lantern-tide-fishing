// Lantern Tide — a dusk fishing day.
// Aim, charge, cast; read the bobber; strike on the bite; then win the
// tension fight against the surge. Three spots, three baits, one short day,
// a log that remembers what it was worth and a dock shop that spends it.

import { SPECIES, SPOTS, BAITS, RODS, pickSpecies, rollWeight, coinValue, rarityStars } from "./fish-catalog.js";
import { PondAudio } from "./sound.js";
import {
  VIEW, drawSky, drawWater, drawDockAndAngler, drawReeds, drawFish,
  drawBobberAndLine, drawParticles, drawHud, drawPrompt, drawPowerMeter,
  drawTensionMeter, drawTitle, drawCatchCard, drawLogStrip, drawPanelList,
  drawBanner, roundRect,
} from "./scene.js";

const canvas = document.getElementById("pond");
const ctx = canvas.getContext("2d");
const audio = new PondAudio();
const params = new URLSearchParams(location.search);

// Small deterministic rng for staged screenshots; live play reseeds itself.
let seed = Number(params.get("seed") || 7) >>> 0;
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
if (!params.get("shot")) seed = (Date.now() % 2147483647) >>> 0;

const DAY_SECONDS = 240;

const s = {
  screen: "title",        // title | play | shop | log | summary
  phase: "aim",           // aim | charge | cast | wait | bite | fight | caught
  paused: false,
  time: 0,
  dayLeft: DAY_SECONDS,
  dusk01: 0.08,
  coins: 20,
  earned: 0,
  catches: 0,
  combo: 0,
  log: [],
  spotIndex: 1,
  baitIndex: 0,
  baitCounts: { crumb: Infinity, worm: 5, glow: 2 },
  rodIndex: 0,
  rodAngle: -0.72,
  power: 0,
  powerDir: 1,
  wind: 0,
  windTimer: 8,
  bobber: { active: false, x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, flight: 0, flightTime: 0.9 },
  bobberDip: 0,
  waitTimer: 0,
  nibbleTimer: 0,
  biteWindow: 0,
  pendingSpecies: null,
  hooked: null,
  hookedName: "",
  hookedDist01: 1,
  tension: 0,
  slackTimer: 0,
  surgeTimer: 3,
  surgeWarn: false,
  surging: 0,
  reeling: false,
  caughtTimer: 0,
  lastCatch: null,
  prompt: "",
  promptHot: false,
  promptTimer: 0,
  particles: [],
  shadows: [],
  bestCoins: Number(localStorage.getItem("lanternTideBestCoins") || 0),
  bestFish: localStorage.getItem("lanternTideBestFish") || "nothing yet",
  biggestKg: 0,
  shopRects: [],
};

// Fields scene.js reads each frame.
function syncSceneFields() {
  s.spotNames = SPOTS.map((spot) => spot.name);
  s.baitName = BAITS[s.baitIndex].name;
  s.baitCount = s.baitCounts[BAITS[s.baitIndex].id] === Infinity ? "∞" : s.baitCounts[BAITS[s.baitIndex].id];
  s.rodName = RODS[s.rodIndex].name;
}

for (let i = 0; i < 6; i++) {
  s.shadows.push({
    x: 420 + rng() * 760,
    y: VIEW.waterY + 46 + rng() * 150,
    len: 44 + rng() * 66,
    dir: rng() > 0.5 ? 1 : -1,
    speed: 12 + rng() * 26,
    phase: rng() * 9,
  });
}

function say(text, seconds = 2.4, hot = false) {
  s.prompt = text;
  s.promptTimer = seconds;
  s.promptHot = hot;
}

function splashAt(x, y, count, color = "#dff2f5") {
  for (let i = 0; i < count; i++) {
    s.particles.push({
      x, y,
      vx: (rng() - 0.5) * 190,
      vy: -60 - rng() * 190,
      r: 1.6 + rng() * 3.2,
      life: 0.55 + rng() * 0.5,
      maxLife: 1,
      color,
      gravity: 520,
    });
  }
}

function sparkleAt(x, y, count) {
  for (let i = 0; i < count; i++) {
    s.particles.push({
      x: x + (rng() - 0.5) * 130,
      y: y + (rng() - 0.5) * 70,
      vx: (rng() - 0.5) * 36,
      vy: -24 - rng() * 44,
      r: 1.8 + rng() * 2.6,
      life: 0.8 + rng() * 0.7,
      maxLife: 1.4,
      color: "#ffd166",
      gravity: -30,
    });
  }
}

function startDay() {
  s.screen = "play";
  s.phase = "aim";
  s.dayLeft = DAY_SECONDS;
  s.coins = 20;
  s.earned = 0;
  s.catches = 0;
  s.combo = 0;
  s.log = [];
  s.biggestKg = 0;
  s.bobber.active = false;
  s.hooked = null;
  s.lastCatch = null;
  say(`${SPOTS[s.spotIndex].name} — ${SPOTS[s.spotIndex].blurb}`, 3.4);
}

function endDay() {
  s.screen = "summary";
  s.bobber.active = false;
  s.hooked = null;
  if (s.earned > s.bestCoins) {
    s.bestCoins = s.earned;
    localStorage.setItem("lanternTideBestCoins", String(s.bestCoins));
  }
  audio.catchFanfare(3);
}

function currentBait() { return BAITS[s.baitIndex]; }
function currentRod() { return RODS[s.rodIndex]; }

function beginCharge() {
  if (s.phase !== "aim") return;
  s.phase = "charge";
  s.power = 0;
  s.powerDir = 1;
}

function releaseCast() {
  if (s.phase !== "charge") return;
  const bait = currentBait();
  if (s.baitCounts[bait.id] !== Infinity) {
    if (s.baitCounts[bait.id] <= 0) {
      s.baitIndex = 0;
      say("Out of that bait — back to crumb balls.", 2.2);
    } else {
      s.baitCounts[bait.id]--;
    }
  }
  const sweet = s.power >= 0.68 && s.power <= 0.8;
  const reach = 430 + s.power * 640 + (s.rodIndex * 26);
  const drift = s.wind * 46 * s.power;
  const toX = Math.max(448, Math.min(1214, VIEW.dockX + reach * Math.cos(s.rodAngle + 0.72) + drift));
  s.bobber = {
    active: true, x: 430, y: 300, fromX: 430, fromY: 300,
    toX, flight: 0, flightTime: 0.72 + s.power * 0.5, sweet,
  };
  s.phase = "cast";
  audio.castWhoosh();
}

function landBobber() {
  const b = s.bobber;
  b.x = b.toX;
  b.y = VIEW.waterY + 4;
  splashAt(b.x, VIEW.waterY + 2, b.sweet ? 26 : 16);
  audio.splash(false);
  const bait = currentBait();
  s.pendingSpecies = pickSpecies(SPOTS[s.spotIndex], bait, s.dusk01, rng);
  const baseWait = 2.6 + rng() * 3.6;
  s.waitTimer = baseWait / bait.biteSpeed / (b.sweet ? 1.35 : 1);
  s.nibbleTimer = 0.9 + rng() * 1.2;
  s.phase = "wait";
  say(b.sweet ? "Sweet spot — something noticed…" : "The bobber settles. Watch it…", 2.0);
}

function startBite() {
  s.phase = "bite";
  s.biteWindow = 0.9;
  s.bobberDip = 15;
  splashAt(s.bobber.x, VIEW.waterY + 2, 12);
  audio.bite();
  say("STRIKE! Press SPACE!", 0.95, true);
}

function strike() {
  if (s.phase === "bite") {
    const quality = s.biteWindow > 0.55 ? "perfect" : "good";
    const species = s.pendingSpecies;
    const dist01 = Math.max(0.25, Math.min(1, (s.bobber.x - VIEW.dockX) / 860));
    s.hooked = {
      species, quality,
      kg: rollWeight(species, rng),
      x: s.bobber.x,
      y: VIEW.waterY + 34 + species.depth * 110,
      leap: 0,
    };
    s.hookedName = species.name;
    s.hookedDist01 = dist01;
    s.tension = quality === "perfect" ? 0.42 : 0.55;
    s.slackTimer = 0;
    s.surgeTimer = 2.4 + rng() * 1.4;
    s.surgeWarn = false;
    s.surging = 0;
    s.phase = "fight";
    s.bobberDip = 0;
    splashAt(s.hooked.x, VIEW.waterY + 2, 30);
    audio.hookSet();
    say(quality === "perfect" ? "Perfect strike — it's on!" : "Hooked! Mind the tension!", 1.8);
  } else if (s.phase === "wait") {
    // Struck at a nibble: the fish bolts and the streak dies.
    s.combo = 0;
    s.bobber.active = false;
    s.phase = "aim";
    splashAt(s.bobber.x, VIEW.waterY + 2, 18);
    audio.escape();
    say("Too eager — it bolted. Wait for the real bite.", 2.6);
  }
}

function loseFish(reason) {
  s.combo = 0;
  s.hooked = null;
  s.bobber.active = false;
  s.phase = "aim";
  if (reason === "snap") { audio.snap(); say("The line snapped! Ease off before the red.", 3); }
  if (reason === "slack") { audio.escape(); say("Slack line — it shook the hook free.", 3); }
}

function landFish() {
  const h = s.hooked;
  s.combo++;
  const coins = coinValue(h.species, h.kg, s.combo - 1) + (h.quality === "perfect" ? 4 : 0);
  s.coins += coins;
  s.earned += coins;
  s.catches++;
  if (h.kg > s.biggestKg) {
    s.biggestKg = h.kg;
    const label = `${h.species.name} ${h.kg.toFixed(2)}kg`;
    if (h.kg > Number(localStorage.getItem("lanternTideBestKg") || 0)) {
      localStorage.setItem("lanternTideBestKg", String(h.kg));
      localStorage.setItem("lanternTideBestFish", label);
      s.bestFish = label;
    }
  }
  const entry = { species: h.species, kg: h.kg, coins, combo: s.combo, quality: h.quality };
  s.log.push(entry);
  s.lastCatch = entry;
  s.hooked = null;
  s.bobber.active = false;
  s.phase = "caught";
  s.caughtTimer = 3.2;
  splashAt(430, VIEW.waterY + 2, 34);
  sparkleAt(430, VIEW.waterY - 70, 22);
  audio.catchFanfare(h.species.rarity);
  audio.coin();
}

function updateFight(dt) {
  const h = s.hooked;
  const rod = currentRod();
  // Surge cycle: a warning shiver, then the run.
  if (s.surging > 0) {
    s.surging -= dt;
    s.tension += dt * 0.34 * h.species.fight;
    s.hookedDist01 = Math.min(1, s.hookedDist01 + dt * 0.035 * h.species.fight);
    if (rng() < dt * 9) splashAt(h.x, VIEW.waterY + 2, 5);
  } else {
    s.surgeTimer -= dt;
    s.surgeWarn = s.surgeTimer < 0.75;
    if (s.surgeTimer <= 0) {
      s.surging = 0.85 + rng() * 0.5;
      s.surgeTimer = 2.3 + rng() * 1.7;
      s.surgeWarn = false;
      h.leap = 1;
      audio.splash(true);
    }
  }
  if (s.reeling) {
    s.tension += dt * (0.5 + h.species.fight * 0.34) / rod.tensionCap;
    const inGreen = s.tension >= 0.2 && s.tension <= 0.8;
    const rate = (inGreen ? 0.105 : 0.035) * rod.reelRate / (0.62 + h.species.fight * 0.55);
    s.hookedDist01 -= dt * rate;
    if (rng() < dt * 14) audio.reelClick();
    if (s.tension > 0.84 && rng() < dt * 5) audio.strain();
  } else {
    s.tension -= dt * 0.52;
  }
  s.tension = Math.max(0, Math.min(1.05, s.tension));
  if (s.tension < 0.06) s.slackTimer += dt; else s.slackTimer = 0;

  h.x = VIEW.dockX + 96 + s.hookedDist01 * 760;
  const baseY = VIEW.waterY + 30 + h.species.depth * 105;
  if (h.leap > 0) {
    h.leap = Math.max(0, h.leap - dt * 1.5);
    h.y = baseY - Math.sin(h.leap * Math.PI) * 118;
  } else {
    h.y = baseY + Math.sin(s.time * 3.1) * 9 - s.tension * 26;
  }

  if (s.tension >= 1) loseFish("snap");
  else if (s.slackTimer > 1.7) loseFish("slack");
  else if (s.hookedDist01 <= 0.02) landFish();
}

function update(dt) {
  s.time += dt;
  audio.updateMusic(dt, s.screen === "play" && !s.paused);
  if (s.promptTimer > 0) {
    s.promptTimer -= dt;
    if (s.promptTimer <= 0) s.prompt = "";
  }
  for (const p of s.particles) {
    p.life -= dt;
    p.vy += (p.gravity || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  for (const sh of s.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x > 1260) { sh.x = 1260; sh.dir = -1; }
    if (sh.x < 360) { sh.x = 360; sh.dir = 1; }
  }
  if (s.screen !== "play" || s.paused) return;

  s.dayLeft -= dt;
  s.dusk01 = 0.08 + 0.92 * (1 - Math.max(0, s.dayLeft) / DAY_SECONDS);
  if (s.dayLeft <= 0) { endDay(); return; }

  s.windTimer -= dt;
  if (s.windTimer <= 0) {
    s.windTimer = 9 + rng() * 7;
    s.wind = rng() * 2 - 1;
  }

  if (s.phase === "charge") {
    s.power += s.powerDir * dt * 0.85;
    if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
    if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
  } else if (s.phase === "cast") {
    const b = s.bobber;
    b.flight += dt / b.flightTime;
    const t = Math.min(1, b.flight);
    b.x = b.fromX + (b.toX - b.fromX) * t;
    const arc = Math.sin(t * Math.PI) * (150 + s.power * 130);
    b.y = b.fromY + (VIEW.waterY + 4 - b.fromY) * t - arc;
    if (t >= 1) landBobber();
  } else if (s.phase === "wait") {
    s.waitTimer -= dt;
    s.nibbleTimer -= dt;
    s.bobberDip = Math.max(0, s.bobberDip - dt * 26);
    if (s.nibbleTimer <= 0 && s.waitTimer > 0.7) {
      s.nibbleTimer = 0.8 + rng() * 1.5;
      s.bobberDip = 6 + rng() * 5;
      audio.nibble();
      if (rng() < 0.55) say("…a nibble. Not yet.", 1.1);
    }
    if (s.waitTimer <= 0) startBite();
  } else if (s.phase === "bite") {
    s.biteWindow -= dt;
    if (s.biteWindow <= 0) {
      s.combo = 0;
      s.bobber.active = false;
      s.phase = "aim";
      s.bobberDip = 0;
      audio.escape();
      say("It took the bait and left. Strike faster!", 2.6);
    }
  } else if (s.phase === "fight") {
    updateFight(dt);
  } else if (s.phase === "caught") {
    s.caughtTimer -= dt;
    if (s.caughtTimer <= 0) { s.phase = "aim"; s.lastCatch = null; }
  }
}

function shopRows() {
  return [
    { left: "1 · Garden Worm ×5", sub: "Faster bites, slightly rarer fish", right: "12 ◎", buy: () => buyBait("worm", 5, 12) },
    { left: "2 · Glow Lure ×3", sub: "Deep-water fish cannot resist the light", right: "24 ◎", buy: () => buyBait("glow", 3, 24) },
    { left: "3 · Ashwood Rod", sub: RODS[1].blurb, right: s.rodIndex >= 1 ? "owned" : "60 ◎", dim: s.rodIndex >= 1, buy: () => buyRod(1) },
    { left: "4 · Brass Reel", sub: RODS[2].blurb, right: s.rodIndex >= 2 ? "owned" : "160 ◎", dim: s.rodIndex >= 2, buy: () => buyRod(2) },
  ];
}

function buyBait(id, count, price) {
  if (s.coins < price) { audio.denied(); say("Not enough coins yet — catch something first.", 2.2); return; }
  s.coins -= price;
  s.baitCounts[id] += count;
  audio.coin();
  say(`Bought ${count} × ${BAITS.find((b) => b.id === id).name}.`, 2);
}

function buyRod(index) {
  if (s.rodIndex >= index) return;
  const price = RODS[index].price;
  if (s.coins < price) { audio.denied(); say(`The ${RODS[index].name} costs ${price} ◎.`, 2.2); return; }
  s.coins -= price;
  s.rodIndex = index;
  audio.catchFanfare(4);
  say(`${RODS[index].name} equipped — feel that balance.`, 2.4);
}

function drawShop() {
  const rows = shopRows();
  drawPanelList(ctx, "The Dock Shop", `Coins in hand: ${s.coins} ◎ — spend them before dark, or don't.`,
    rows.map((r) => ({ left: r.left, sub: r.sub, right: r.right, dim: r.dim })),
    "Press 1–4 or click to buy · B or ESC to return to the water");
}

function drawLogBook() {
  const seen = new Map();
  for (const entry of s.log) {
    const cur = seen.get(entry.species.id) || { count: 0, best: 0, coins: 0 };
    cur.count++;
    cur.best = Math.max(cur.best, entry.kg);
    cur.coins += entry.coins;
    seen.set(entry.species.id, cur);
  }
  const rows = SPECIES.map((sp) => {
    const got = seen.get(sp.id);
    return {
      left: got ? sp.name : "· · · unknown · · ·",
      sub: got ? `${rarityStars(sp.rarity)}  best ${got.best.toFixed(2)} kg` : `${rarityStars(sp.rarity)}  not yet caught today`,
      right: got ? `×${got.count} · ${got.coins} ◎` : "",
      dim: !got,
      highlight: sp.rarity >= 5 && !!got,
    };
  });
  drawPanelList(ctx, "Today's Log Book", `${s.catches} fish · ${s.earned} ◎ earned · streak best is in your hands`,
    rows, "L or ESC to return to the water");
}

function drawSummary() {
  const speciesCount = new Set(s.log.map((e) => e.species.id)).size;
  const best = s.log.reduce((a, e) => (e.coins > (a?.coins || 0) ? e : a), null);
  const rows = [
    { left: "Fish caught", sub: `${speciesCount} species in the log book`, right: `${s.catches}` },
    { left: "Coins earned", sub: `Best day on record: ${s.bestCoins} ◎`, right: `${s.earned} ◎`, highlight: true },
    { left: "Biggest fish", sub: best ? `Most valuable: ${best.species.name} for ${best.coins} ◎` : "The pond kept its secrets", right: s.biggestKg ? `${s.biggestKg.toFixed(2)} kg` : "—" },
    ...s.log.slice(-4).map((e) => ({
      left: e.species.name, sub: `${rarityStars(e.species.rarity)}  ${e.kg.toFixed(2)} kg`, right: `${e.coins} ◎`,
    })),
  ];
  drawPanelList(ctx, "The Day Is Done", "Lanterns lit, bucket full or not — the pond keeps the rest.",
    rows, "Press SPACE or click to fish another day");
}

function drawAimGuide(tip) {
  if (s.screen !== "play" || (s.phase !== "aim" && s.phase !== "charge")) return;
  const power = s.phase === "charge" ? s.power : 0.45;
  const reach = 430 + power * 640 + s.rodIndex * 26;
  const landX = Math.max(448, Math.min(1214, VIEW.dockX + reach * Math.cos(s.rodAngle + 0.72) + s.wind * 46 * power));
  ctx.fillStyle = "#ffd166";
  ctx.strokeStyle = "rgba(44,32,21,0.65)";
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 9; i++) {
    const t = i / 10;
    const x = tip.x + (landX - tip.x) * t;
    const y = tip.y + (VIEW.waterY - tip.y) * t - Math.sin(t * Math.PI) * (120 + power * 110);
    ctx.globalAlpha = 0.95 - t * 0.4;
    ctx.beginPath(); ctx.arc(x, y, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,209,102,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(landX, VIEW.waterY + 4, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
}

function draw() {
  syncSceneFields();
  drawSky(ctx, s.dusk01, s.time);
  drawWater(ctx, s.dusk01, s.time, s.shadows);
  drawReeds(ctx, s.time, SPOTS[s.spotIndex].id);
  const { tip } = drawDockAndAngler(ctx, s, s.time);
  drawAimGuide(tip);

  if (s.phase === "fight" && s.hooked) {
    const h = s.hooked;
    drawFish(ctx, h.x, h.y, 92 + h.species.fight * 74, h.species, -1, s.time * 11);
    if (h.y < VIEW.waterY + 16 && Math.random() < 0.3) splashAt(h.x, VIEW.waterY + 2, 2);
  }
  if (s.phase === "caught" && s.lastCatch) {
    drawFish(ctx, 430, VIEW.waterY - 88 + Math.sin(s.time * 5) * 6, 132, s.lastCatch.species, 1, s.time * 9);
  }
  drawBobberAndLine(ctx, s, tip, s.time);
  drawParticles(ctx, s.particles);

  if (s.screen === "title") {
    drawTitle(ctx, s, s.time);
    return;
  }
  drawHud(ctx, s);
  drawLogStrip(ctx, s);
  drawPrompt(ctx, s);
  drawPowerMeter(ctx, s);
  drawTensionMeter(ctx, s);
  if (s.phase === "caught") drawCatchCard(ctx, s);
  if (s.screen === "shop") drawShop();
  if (s.screen === "log") drawLogBook();
  if (s.screen === "summary") drawSummary();
  if (s.paused) drawBanner(ctx, "Paused", "The pond waits. Press P to keep fishing.");
}

function pressAction() {
  audio.ensure();
  if (s.screen === "title") { startDay(); return; }
  if (s.screen === "summary") { startDay(); return; }
  if (s.screen !== "play" || s.paused) return;
  if (s.phase === "aim") beginCharge();
  else if (s.phase === "wait" || s.phase === "bite") strike();
  else if (s.phase === "fight") s.reeling = true;
  else if (s.phase === "caught") { s.phase = "aim"; s.lastCatch = null; }
}

function releaseAction() {
  if (s.screen !== "play") return;
  if (s.phase === "charge") releaseCast();
  s.reeling = false;
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.w,
    y: (event.clientY - rect.top) / rect.height * VIEW.h,
  };
}

canvas.addEventListener("mousemove", (event) => {
  const p = canvasPos(event);
  const gripX = 254, gripY = 330;
  const angle = Math.atan2(p.y - gripY, Math.max(60, p.x - gripX));
  s.rodAngle = Math.max(-1.18, Math.min(-0.18, angle));
});
canvas.addEventListener("mousedown", (event) => {
  if (s.screen === "shop") {
    const p = canvasPos(event);
    const rows = shopRows();
    const w = 640, h = 120 + rows.length * 62;
    const x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2 - 20;
    rows.forEach((row, i) => {
      const yy = y + 104 + i * 62;
      if (p.x > x && p.x < x + w && p.y > yy - 6 && p.y < yy + 48) row.buy();
    });
    return;
  }
  pressAction();
});
window.addEventListener("mouseup", releaseAction);

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  audio.ensure();
  if (key === "m") { say(audio.toggleMute() ? "Sound off." : "Sound on.", 1.4); return; }
  if (key === " " || key === "enter") { event.preventDefault(); pressAction(); return; }
  if (s.screen === "shop") {
    const rows = shopRows();
    const idx = Number(key) - 1;
    if (rows[idx]) rows[idx].buy();
    if (key === "b" || key === "escape") s.screen = "play";
    return;
  }
  if (s.screen === "log") {
    if (key === "l" || key === "escape") s.screen = "play";
    return;
  }
  if (s.screen !== "play") return;
  if (key === "p" || key === "escape") { s.paused = !s.paused; return; }
  if (s.paused) return;
  if (key >= "1" && key <= "3" && s.phase === "aim") {
    s.spotIndex = Number(key) - 1;
    audio.uiClick();
    say(`${SPOTS[s.spotIndex].name} — ${SPOTS[s.spotIndex].blurb}`, 3);
  } else if (key === "q" && s.phase === "aim") {
    s.baitIndex = (s.baitIndex + 1) % BAITS.length;
    audio.uiClick();
    say(`${currentBait().name}: ${currentBait().blurb}`, 2.2);
  } else if (key === "b" && s.phase === "aim") {
    s.screen = "shop";
  } else if (key === "l") {
    s.screen = "log";
  } else if (key === "arrowup") {
    s.rodAngle = Math.max(-1.18, s.rodAngle - 0.05);
  } else if (key === "arrowdown") {
    s.rodAngle = Math.min(-0.18, s.rodAngle + 0.05);
  }
});
window.addEventListener("keyup", (event) => {
  if (event.key === " ") releaseAction();
});

// Staged moments for screenshots (?shot=fight|title|cast|log): real states
// the game itself reaches, arranged so the maker can photograph them.
function stageShot(name) {
  const demoLog = [
    { species: SPECIES[2], kg: 1.24, coins: 21, combo: 1, quality: "good" },
    { species: SPECIES[4], kg: 1.86, coins: 44, combo: 2, quality: "perfect" },
    { species: SPECIES[3], kg: 2.41, coins: 35, combo: 3, quality: "good" },
    { species: SPECIES[6], kg: 3.12, coins: 88, combo: 4, quality: "perfect" },
  ];
  if (name === "title") {
    s.dusk01 = 0.55;
    s.catches = 4;
    return;
  }
  startDay();
  s.log = demoLog.slice();
  s.catches = demoLog.length;
  s.combo = 4;
  s.earned = 188;
  s.coins = 208;
  s.biggestKg = 3.12;
  if (name === "cast") {
    s.dusk01 = 0.34;
    s.dayLeft = 158;
    s.phase = "charge";
    s.power = 0.72;
    s.rodAngle = -0.86;
    s.prompt = "";
  } else if (name === "fight") {
    s.dusk01 = 0.78;
    s.dayLeft = 54;
    s.spotIndex = 2;
    s.baitIndex = 2;
    const species = SPECIES[8]; // Lantern Eel, glowing on the line
    s.hooked = { species, quality: "perfect", kg: 1.94, x: 1006, y: VIEW.waterY - 40, leap: 0.58 };
    s.hookedName = species.name;
    s.hookedDist01 = 0.78;
    s.tension = 0.45;
    s.surgeTimer = 99;
    s.surgeWarn = false;
    s.phase = "fight";
    s.bobber.active = true;
    s.bobber.x = 1006;
    s.bobber.y = VIEW.waterY + 4;
    s.prompt = "";
    splashAt(1006, VIEW.waterY + 2, 26);
  } else if (name === "log") {
    s.dusk01 = 0.96;
    s.dayLeft = 9;
    s.screen = "log";
    s.prompt = "";
  }
}
if (params.get("shot")) stageShot(params.get("shot"));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
