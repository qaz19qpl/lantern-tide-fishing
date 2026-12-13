// Lantern Tide scene: all canvas painting — sky, water, dock, angler,
// fish, line and every panel. Reads the state game.js owns; draws, never decides.

import { rarityStars } from "./fish-catalog.js";

export const VIEW = { w: 1280, h: 720, waterY: 438, dockX: 318 };

const INK = "#f3e9d2";
const PANEL = "rgba(16,24,43,0.82)";
const GOLD = "#ffd166";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;
}

// dusk01: 0 = late afternoon, 1 = full night with lanterns lit.
export function drawSky(ctx, dusk01, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, mixColor("#7fb2d9", "#131c38", dusk01));
  grad.addColorStop(0.55, mixColor("#f2c48d", "#3a3560", dusk01));
  grad.addColorStop(1, mixColor("#ffd9a0", "#7a4a63", dusk01));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);

  // Stars fade in with the dark.
  if (dusk01 > 0.35) {
    ctx.fillStyle = `rgba(255,246,220,${(dusk01 - 0.35) * 1.3})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % VIEW.w;
      const y = (i * 97.7) % 300;
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun sinks; moon rises opposite.
  const sunX = 980, sunY = lerp(150, 470, dusk01);
  if (sunY < VIEW.waterY + 30) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, "rgba(255,214,140,0.85)");
    glow.addColorStop(1, "rgba(255,160,90,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = "#ffe3ae";
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (dusk01 > 0.45) {
    const mx = 150, my = lerp(240, 96, (dusk01 - 0.45) / 0.55);
    ctx.fillStyle = "#f6efdc";
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mixColor("#7fb2d9", "#131c38", dusk01);
    ctx.beginPath(); ctx.arc(mx + 12, my - 6, 22, 0, Math.PI * 2); ctx.fill();
  }

  // Far hills and a pine ridge.
  ctx.fillStyle = mixColor("#5d7f8c", "#1d2748", dusk01);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.w; x += 40) {
    ctx.lineTo(x, VIEW.waterY - 66 - 46 * Math.sin(x * 0.004 + 1.2) - 18 * Math.sin(x * 0.013));
  }
  ctx.lineTo(VIEW.w, VIEW.waterY);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = mixColor("#3f6350", "#16233d", dusk01);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.w; x += 32) {
    ctx.lineTo(x, VIEW.waterY - 26 - 22 * Math.sin(x * 0.007 + 4));
  }
  ctx.lineTo(VIEW.w, VIEW.waterY);
  ctx.closePath(); ctx.fill();
  // Pines along the ridge.
  ctx.fillStyle = mixColor("#2f4f3e", "#101a30", dusk01);
  for (let i = 0; i < 26; i++) {
    const x = 340 + i * 37 + ((i * 53) % 17);
    const base = VIEW.waterY - 34 - 20 * Math.sin(x * 0.007 + 4);
    const hgt = 34 + ((i * 29) % 26);
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x - 9, base);
    ctx.lineTo(x + 9, base);
    ctx.closePath(); ctx.fill();
  }

  // Drifting clouds.
  ctx.fillStyle = `rgba(255,240,220,${0.5 - dusk01 * 0.32})`;
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 + t * (6 + i * 2)) % (VIEW.w + 320)) - 160;
    const cy = 62 + i * 44;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawWater(ctx, dusk01, t, shadows) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  grad.addColorStop(0, mixColor("#4f93a8", "#1c2c52", dusk01));
  grad.addColorStop(0.35, mixColor("#2f6f8c", "#16244a", dusk01));
  grad.addColorStop(1, mixColor("#17445e", "#0a142e", dusk01));
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);

  // Sun / lantern glitter path.
  ctx.strokeStyle = `rgba(255,205,130,${0.35 - dusk01 * 0.12})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const y = VIEW.waterY + 12 + i * 6.4;
    const spread = 26 + i * 3.4;
    const x = 980 + Math.sin(t * 1.7 + i * 2.3) * spread * 0.55;
    const len = 14 + ((i * 37) % 30);
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2.2 + i));
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Gentle wave strokes.
  ctx.strokeStyle = "rgba(220,240,245,0.20)";
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = VIEW.waterY + 26 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 24) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Fish shadows cruising under the surface.
  for (const sh of shadows) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.scale(sh.dir, 1);
    ctx.fillStyle = "rgba(8,20,38,0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 0, sh.len / 2, sh.len * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-sh.len / 2, 0);
    ctx.lineTo(-sh.len / 2 - sh.len * 0.22, -sh.len * 0.14 + Math.sin(t * 6 + sh.phase) * 3);
    ctx.lineTo(-sh.len / 2 - sh.len * 0.22, sh.len * 0.14 - Math.sin(t * 6 + sh.phase) * 3);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Surface line.
  ctx.strokeStyle = "rgba(255,235,200,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 16) {
    const y = VIEW.waterY + Math.sin(x * 0.03 + t * 2) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function drawDockAndAngler(ctx, s, t) {
  const deckY = VIEW.waterY + 14;
  // Pilings.
  ctx.fillStyle = "#4a3524";
  for (const x of [36, 150, 262]) ctx.fillRect(x, deckY, 16, 120);
  // Planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? "#7a5a38" : "#86643e";
    ctx.fillRect(i * 36, deckY - 12, 34, 14);
  }
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(0, deckY + 2, VIEW.dockX, 5);

  // Lantern post — the namesake. Glows harder as dusk deepens.
  const lx = 292, ly = deckY - 128;
  ctx.strokeStyle = "#3c2b1c";
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(lx, deckY - 10); ctx.lineTo(lx, ly); ctx.lineTo(lx + 34, ly + 4); ctx.stroke();
  const glowR = 46 + s.dusk01 * 90 + Math.sin(t * 7) * 4;
  const glow = ctx.createRadialGradient(lx + 34, ly + 26, 4, lx + 34, ly + 26, glowR);
  glow.addColorStop(0, `rgba(255,190,90,${0.35 + s.dusk01 * 0.45})`);
  glow.addColorStop(1, "rgba(255,160,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(lx + 34 - glowR, ly + 26 - glowR, glowR * 2, glowR * 2);
  ctx.fillStyle = "#2c2015";
  roundRect(ctx, lx + 22, ly + 8, 24, 34, 5); ctx.fill();
  ctx.fillStyle = "#ffcf7d";
  roundRect(ctx, lx + 26, ly + 13, 16, 24, 4); ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(lx + 34, ly + 25, 5 + Math.sin(t * 9) * 0.8, 0, Math.PI * 2); ctx.fill();

  // Tackle crate and bucket of the day's catch.
  ctx.fillStyle = "#6b4a2c";
  ctx.fillRect(52, deckY - 44, 62, 34);
  ctx.strokeStyle = "#4a3524"; ctx.lineWidth = 3;
  ctx.strokeRect(52, deckY - 44, 62, 34);
  ctx.beginPath(); ctx.moveTo(52, deckY - 27); ctx.lineTo(114, deckY - 27); ctx.stroke();
  ctx.fillStyle = "#8a8f96";
  ctx.beginPath();
  ctx.moveTo(128, deckY - 40); ctx.lineTo(168, deckY - 40);
  ctx.lineTo(162, deckY - 8); ctx.lineTo(134, deckY - 8);
  ctx.closePath(); ctx.fill();
  if (s.catches > 0) {
    ctx.fillStyle = "#c97e4a";
    ctx.beginPath(); ctx.ellipse(148, deckY - 42, 15, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7fae56";
    ctx.beginPath(); ctx.ellipse(142, deckY - 46, 12, 4, 0.4, 0, Math.PI * 2); ctx.fill();
  }

  // The angler: coat, hat, arms to the rod grip. Rod bends with tension.
  const ax = 212, ay = deckY - 12;
  const lean = s.phase === "fight" ? s.tension * 10 : s.phase === "charge" ? -s.power * 8 : 0;
  ctx.strokeStyle = "#2e3d5c";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax - 14, ay); ctx.stroke(); // back leg
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 62); ctx.lineTo(ax + 20, ay); ctx.stroke(); // front leg
  ctx.strokeStyle = "#b8573f"; // rust-red coat
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax, ay - 60); ctx.lineTo(ax + 8 + lean, ay - 118); ctx.stroke();
  const shoulder = { x: ax + 8 + lean, y: ay - 116 };
  ctx.fillStyle = "#e8b98d";
  ctx.beginPath(); ctx.arc(shoulder.x + 2, shoulder.y - 20, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d9a441"; // straw hat
  ctx.beginPath(); ctx.ellipse(shoulder.x + 2, shoulder.y - 29, 24, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulder.x + 2, shoulder.y - 34, 13, 8, 0, Math.PI, Math.PI * 2); ctx.fill();

  const grip = { x: shoulder.x + 34, y: shoulder.y + 16 };
  ctx.strokeStyle = "#9c4a34";
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y + 4); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulder.x - 2, shoulder.y + 10); ctx.lineTo(grip.x - 12, grip.y + 12); ctx.stroke();

  // Rod: quadratic bend toward the pull.
  const aim = s.rodAngle;
  const rodLen = 196;
  const bend = s.phase === "fight" ? s.tension * 64 : s.phase === "charge" ? s.power * 30 : 6;
  const tip = {
    x: grip.x + Math.cos(aim) * rodLen - bend * 0.35,
    y: grip.y + Math.sin(aim) * rodLen + bend * 0.75,
  };
  const ctrl = {
    x: grip.x + Math.cos(aim) * rodLen * 0.55,
    y: grip.y + Math.sin(aim) * rodLen * 0.55 + bend * 0.25,
  };
  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 10); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  // Reel.
  ctx.fillStyle = "#c8a24a";
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a5f22";
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 12, 3.4, 0, Math.PI * 2); ctx.fill();

  return { grip, tip };
}

export function drawReeds(ctx, t, spotId) {
  const clusters = spotId === "reeds" ? [356, 430, 1120, 1206] : spotId === "pier" ? [1180, 1240] : [1216];
  ctx.lineCap = "round";
  for (const baseX of clusters) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (i - 4) * 7;
      const hgt = 74 + ((i * 41) % 58);
      const sway = Math.sin(t * 1.4 + i * 1.3 + baseX) * 7;
      ctx.strokeStyle = i % 3 ? "#3e6b46" : "#54855a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.waterY + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW.waterY - hgt * 0.5, x + sway, VIEW.waterY - hgt);
      ctx.stroke();
      if (i % 4 === 1) {
        ctx.fillStyle = "#6b4a2c";
        ctx.beginPath(); ctx.ellipse(x + sway, VIEW.waterY - hgt + 12, 4.5, 13, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Lily pads near the reeds.
  ctx.fillStyle = "rgba(62,107,70,0.85)";
  for (const [x, y, r] of [[470, 486, 26], [540, 512, 19], [1086, 500, 23], [1148, 534, 17]]) {
    ctx.beginPath(); ctx.ellipse(x, y + Math.sin(t * 1.8 + x) * 2, r, r * 0.32, 0, 0.35, Math.PI * 2 - 0.35); ctx.fill();
  }
  ctx.fillStyle = "#f2a7c3";
  ctx.beginPath(); ctx.arc(470, 480 + Math.sin(t * 1.8) * 2, 6, 0, Math.PI * 2); ctx.fill();
}

export function drawFish(ctx, x, y, len, species, flip, wiggle, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;
  const hgt = len * (species.mark === "whiskers" ? 0.34 : species.mark === "snout" ? 0.2 : 0.3);
  const tailSwing = Math.sin(wiggle) * len * 0.1;
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.66, -hgt * 0.75 + tailSwing);
  ctx.lineTo(-len * 0.6, tailSwing * 0.6);
  ctx.lineTo(-len * 0.66, hgt * 0.75 + tailSwing);
  ctx.closePath(); ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, hgt, 0, 0, Math.PI * 2);
  ctx.fill();
  if (species.mark === "snout") {
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.moveTo(len * 0.4, -hgt * 0.4);
    ctx.lineTo(len * 0.78, 0);
    ctx.lineTo(len * 0.4, hgt * 0.4);
    ctx.closePath(); ctx.fill();
  }
  // Dorsal fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -hgt * 0.8);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 1.5, len * 0.24, -hgt * 0.75);
  ctx.closePath(); ctx.fill();
  // Pectoral fin.
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.42, len * 0.11, hgt * 0.34, 0.7 + Math.sin(wiggle * 1.4) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Markings.
  if (species.mark === "bars") {
    ctx.fillStyle = "rgba(30,50,30,0.45)";
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.17, -hgt * 0.85, len * 0.07, hgt * 1.6);
  } else if (species.mark === "stripe") {
    ctx.fillStyle = "rgba(255,240,210,0.65)";
    ctx.fillRect(-len * 0.44, -hgt * 0.14, len * 0.88, hgt * 0.3);
  } else if (species.mark === "spots" || species.mark === "scales") {
    ctx.fillStyle = species.mark === "spots" ? "rgba(40,60,90,0.55)" : "rgba(140,80,40,0.4)";
    for (let i = 0; i < 12; i++) {
      const px = -len * 0.36 + ((i * 53) % 70) / 100 * len;
      const py = -hgt * 0.55 + ((i * 31) % 80) / 100 * hgt;
      ctx.beginPath(); ctx.arc(px, py, len * 0.028, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.mark === "glow") {
    ctx.fillStyle = "#ffd98a";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.32 + i * len * 0.16, Math.sin(i * 1.4) * hgt * 0.3, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.75);
    glow.addColorStop(0, "rgba(255,200,110,0.4)");
    glow.addColorStop(1, "rgba(255,200,110,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-len * 0.8, -len * 0.8, len * 1.6, len * 1.6);
  } else if (species.mark === "whiskers") {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2.4;
    for (const dy of [-0.25, 0.05, 0.35]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, dy * hgt);
      ctx.quadraticCurveTo(len * 0.66, dy * hgt * 1.6, len * 0.8, dy * hgt * 2.1 + Math.sin(wiggle + dy * 9) * 3);
      ctx.stroke();
    }
  }
  // Gill + eye + mouth.
  ctx.strokeStyle = "rgba(20,30,40,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.28, 0, hgt * 0.72, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#14202e";
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.28, Math.max(2.4, len * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.36, Math.max(1, len * 0.014), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,40,0.55)";
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.12, len * 0.05, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

export function drawBobberAndLine(ctx, s, tip, t) {
  const b = s.bobber;
  if (!b.active) {
    // Idle line hangs from the tip with the hook.
    ctx.strokeStyle = "rgba(245,240,225,0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 26, tip.y + 74, tip.x + 18 + Math.sin(t * 1.8) * 4, tip.y + 128);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(tip.x + 18 + Math.sin(t * 1.8) * 4, tip.y + 132, 4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const target = s.phase === "fight" && s.hooked
    ? { x: s.hooked.x, y: s.hooked.y - 6 }
    : { x: b.x, y: b.y };
  const sag = s.phase === "fight" ? Math.max(4, 42 - s.tension * 40) : 46;
  ctx.strokeStyle = s.phase === "fight" && s.tension > 0.82 ? "#ff9a7a" : "rgba(245,240,225,0.9)";
  ctx.lineWidth = s.phase === "fight" ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (s.phase !== "fight") {
    // Bobber: red over white, dipping on nibbles.
    const dip = s.bobberDip || 0;
    const y = b.y + dip + Math.sin(t * 2.6 + b.x) * 1.6;
    ctx.fillStyle = "#e8e2d2";
    ctx.beginPath(); ctx.arc(b.x, y, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#d64541";
    ctx.beginPath(); ctx.arc(b.x, y, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a2f2c";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(b.x, y - 8); ctx.lineTo(b.x, y - 20 - dip * 0.4); ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(b.x, y - 22 - dip * 0.4, 3.6, 0, Math.PI * 2); ctx.fill();
    // Ripple rings.
    for (let i = 0; i < 3; i++) {
      const r = ((t * 22 + i * 17) % 52) + 8;
      ctx.strokeStyle = `rgba(230,245,250,${0.34 * (1 - r / 60)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(b.x, VIEW.waterY + 3, r, r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function chip(ctx, x, y, label, value, accent = GOLD) {
  ctx.font = "11px Georgia, serif";
  const labelW = ctx.measureText(label.toUpperCase()).width;
  ctx.font = "700 20px Georgia, serif";
  const w = Math.max(labelW, ctx.measureText(value).width) + 26;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, 52, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.35)";
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, 52, 10); ctx.stroke();
  ctx.fillStyle = "rgba(243,233,210,0.72)";
  ctx.font = "11px Georgia, serif";
  ctx.fillText(label.toUpperCase(), x + 13, y + 19);
  ctx.fillStyle = accent;
  ctx.font = "700 20px Georgia, serif";
  ctx.fillText(value, x + 13, y + 43);
  return w;
}

export function drawHud(ctx, s) {
  let x = 16;
  x += chip(ctx, x, 14, "Coins", `${s.coins} ◎`) + 10;
  x += chip(ctx, x, 14, "Caught", `${s.catches} fish`) + 10;
  x += chip(ctx, x, 14, "Streak", s.combo > 1 ? `×${s.combo} combo` : "—") + 10;
  const mins = Math.max(0, Math.ceil(s.dayLeft));
  const clock = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}`;
  x += chip(ctx, x, 14, "Daylight left", clock, s.dayLeft < 30 ? "#ff9a7a" : GOLD) + 10;
  chip(ctx, x, 14, "Best day", `${s.bestCoins} ◎`, "#bcd7ea");

  // Spot tabs, top right.
  const labels = s.spotNames;
  let tx = VIEW.w - 16;
  ctx.font = "600 15px Georgia, serif";
  for (let i = labels.length - 1; i >= 0; i--) {
    const w = ctx.measureText(labels[i]).width + 34;
    tx -= w;
    ctx.fillStyle = i === s.spotIndex ? "rgba(255,209,102,0.92)" : PANEL;
    roundRect(ctx, tx, 14, w, 40, 10); ctx.fill();
    ctx.fillStyle = i === s.spotIndex ? "#2c2015" : INK;
    ctx.fillText(`${i + 1} ${labels[i]}`, tx + 12, 40);
    tx -= 8;
  }
  // Bait + rod line under the tabs.
  ctx.fillStyle = PANEL;
  roundRect(ctx, VIEW.w - 356, 62, 340, 40, 10); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = "15px Georgia, serif";
  ctx.fillText(`Q ${s.baitName} ×${s.baitCount}    ·    ${s.rodName}`, VIEW.w - 340, 88);

  // Breeze indicator.
  ctx.fillStyle = "rgba(243,233,210,0.85)";
  ctx.font = "italic 14px Georgia, serif";
  const breeze = s.wind > 0.25 ? "breeze →" : s.wind < -0.25 ? "← breeze" : "still air";
  ctx.fillText(breeze, 18, 92);
}

export function drawPrompt(ctx, s) {
  if (!s.prompt) return;
  ctx.font = "700 30px Georgia, serif";
  const w = ctx.measureText(s.prompt).width + 56;
  const x = (VIEW.w - w) / 2, y = 108;
  ctx.fillStyle = s.promptHot ? "rgba(214,69,65,0.92)" : PANEL;
  roundRect(ctx, x, y, w, 52, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.6)";
  roundRect(ctx, x, y, w, 52, 14); ctx.stroke();
  ctx.fillStyle = "#fff8e8";
  ctx.textAlign = "center";
  ctx.fillText(s.prompt, VIEW.w / 2, y + 36);
  ctx.textAlign = "left";
}

export function drawPowerMeter(ctx, s) {
  if (s.phase !== "charge" && s.phase !== "aim") return;
  const x = 392, y = 596, w = 496, h = 26;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x - 14, y - 38, w + 28, 86, 12); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = "600 16px Georgia, serif";
  ctx.fillText(s.phase === "charge" ? "Release to cast — gold band is the sweet spot" : "Hold SPACE or mouse to charge your cast", x, y - 14);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#5d9a94");
  grad.addColorStop(0.62, "#ffd166");
  grad.addColorStop(0.82, "#f4a259");
  grad.addColorStop(1, "#d64541");
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = grad;
  if (s.power > 0.01) { roundRect(ctx, x, y, w * s.power, h, 8); ctx.fill(); }
  ctx.strokeStyle = "#fff3cf";
  ctx.lineWidth = 2.4;
  const sweetX = x + w * 0.68;
  ctx.beginPath(); ctx.moveTo(sweetX, y - 4); ctx.lineTo(sweetX, y + h + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * 0.8, y - 4); ctx.lineTo(x + w * 0.8, y + h + 4); ctx.stroke();
}

export function drawTensionMeter(ctx, s) {
  if (s.phase !== "fight") return;
  const x = 392, y = 596, w = 496, h = 26;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x - 14, y - 64, w + 28, 112, 12); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = "700 18px Georgia, serif";
  ctx.fillText(`${s.hookedName} on the line!`, x, y - 38);
  ctx.font = "14px Georgia, serif";
  ctx.fillStyle = "rgba(243,233,210,0.85)";
  ctx.fillText(s.surgeWarn ? "It is about to surge — ease off!" : "Hold to reel · release to ease · keep tension in the green", x, y - 16);
  // Zones: slack / green / danger.
  ctx.fillStyle = "#4a6b8a"; roundRect(ctx, x, y, w * 0.22, h, 8); ctx.fill();
  ctx.fillStyle = "#6fbf73"; ctx.fillRect(x + w * 0.22, y, w * 0.56, h);
  ctx.fillStyle = "#d64541"; ctx.fillRect(x + w * 0.78, y, w * 0.22, h);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(x + w * s.tension, y, w * (1 - s.tension), h);
  ctx.fillStyle = "#ffffff";
  const nx = x + w * Math.min(1, s.tension);
  ctx.beginPath();
  ctx.moveTo(nx, y - 7); ctx.lineTo(nx - 7, y - 16); ctx.lineTo(nx + 7, y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 1.6, y - 4, 3.2, h + 8);
  // Distance-to-dock bar.
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x, y + 34, w, 10, 5); ctx.fill();
  ctx.fillStyle = GOLD;
  roundRect(ctx, x, y + 34, w * (1 - s.hookedDist01), 10, 5); ctx.fill();
}

export function drawTitle(ctx, s, t) {
  ctx.fillStyle = "rgba(10,16,32,0.42)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillText("a dusk fishing day on the lantern pond", VIEW.w / 2, 150);
  ctx.fillStyle = "#fff8e8";
  ctx.font = "700 96px Georgia, serif";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 18;
  ctx.fillText("LANTERN TIDE", VIEW.w / 2, 248);
  ctx.shadowBlur = 0;
  ctx.font = "20px Georgia, serif";
  ctx.fillStyle = INK;
  const lines = [
    "Aim with the mouse, hold to charge, release to cast.",
    "Watch the bobber — strike on the bite, then reel against the surge.",
    "Three spots, three baits, one short day. Rare fish wake at dusk.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, 306 + i * 32));
  const pulse = 0.75 + 0.25 * Math.sin(t * 3.2);
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  roundRect(ctx, VIEW.w / 2 - 190, 428, 380, 62, 16); ctx.fill();
  ctx.fillStyle = "#2c2015";
  ctx.font = "700 27px Georgia, serif";
  ctx.fillText("Click or press SPACE to fish", VIEW.w / 2, 468);
  ctx.fillStyle = "rgba(243,233,210,0.85)";
  ctx.font = "16px Georgia, serif";
  ctx.fillText(`Best day so far: ${s.bestCoins} ◎   ·   Biggest catch: ${s.bestFish}`, VIEW.w / 2, 536);
  ctx.textAlign = "left";
}

export function drawCatchCard(ctx, s) {
  const c = s.lastCatch;
  if (!c) return;
  const x = 838, y = 168, w = 404, h = 238;
  ctx.fillStyle = "rgba(20,28,50,0.92)";
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillText(c.quality === "perfect" ? "Perfect strike!" : "Caught!", x + 24, y + 38);
  ctx.fillStyle = "#fff8e8";
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText(c.species.name, x + 24, y + 78);
  ctx.fillStyle = GOLD;
  ctx.font = "20px Georgia, serif";
  ctx.fillText(rarityStars(c.species.rarity), x + 24, y + 108);
  drawFish(ctx, x + w - 104, y + 96, 150, c.species, 1, s.time * 7);
  ctx.fillStyle = INK;
  ctx.font = "19px Georgia, serif";
  ctx.fillText(`${c.kg.toFixed(2)} kg`, x + 24, y + 146);
  ctx.fillText(`Sold at the dock for ${c.coins} ◎`, x + 24, y + 176);
  ctx.fillStyle = "rgba(243,233,210,0.8)";
  ctx.font = "15px Georgia, serif";
  ctx.fillText(c.combo > 1 ? `Streak ×${c.combo} — bonus included` : "Cast again to build a streak", x + 24, y + 206);
}

export function drawLogStrip(ctx, s) {
  // The day's log, always on screen: what the day was worth so far.
  const x = 16, y = 556, w = 330, h = 140;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.35)";
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = "700 16px Georgia, serif";
  ctx.fillText("TODAY'S LOG", x + 16, y + 26);
  ctx.fillStyle = INK;
  ctx.font = "15px Georgia, serif";
  const rows = s.log.slice(-4);
  if (rows.length === 0) {
    ctx.fillStyle = "rgba(243,233,210,0.7)";
    ctx.fillText("Nothing yet — the pond is patient.", x + 16, y + 56);
  }
  rows.forEach((entry, i) => {
    const yy = y + 54 + i * 24;
    ctx.fillStyle = INK;
    ctx.fillText(`${entry.species.name}`, x + 16, yy);
    ctx.fillStyle = "rgba(243,233,210,0.75)";
    ctx.fillText(`${entry.kg.toFixed(2)}kg`, x + 196, yy);
    ctx.fillStyle = GOLD;
    ctx.fillText(`${entry.coins} ◎`, x + 272, yy);
  });
}

export function drawPanelList(ctx, title, subtitle, rows, footer) {
  const rowH = rows.length > 6 ? 44 : 62;
  const w = 640, h = 120 + rows.length * rowH;
  const x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2 - 20;
  ctx.fillStyle = "rgba(8,12,26,0.55)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = "rgba(18,26,48,0.96)";
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.fillStyle = "#fff8e8";
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText(title, x + 34, y + 52);
  ctx.fillStyle = "rgba(243,233,210,0.8)";
  ctx.font = "italic 16px Georgia, serif";
  ctx.fillText(subtitle, x + 34, y + 80);
  rows.forEach((row, i) => {
    const yy = y + 104 + i * rowH;
    const compact = rowH < 62;
    if (row.highlight) {
      ctx.fillStyle = "rgba(255,209,102,0.16)";
      roundRect(ctx, x + 18, yy - 6, w - 36, rowH - 8, 10); ctx.fill();
    }
    ctx.fillStyle = row.dim ? "rgba(243,233,210,0.45)" : INK;
    ctx.font = compact ? "700 17px Georgia, serif" : "700 20px Georgia, serif";
    ctx.fillText(row.left, x + 34, yy + (compact ? 15 : 22));
    ctx.font = compact ? "13px Georgia, serif" : "15px Georgia, serif";
    ctx.fillStyle = row.dim ? "rgba(243,233,210,0.4)" : "rgba(243,233,210,0.78)";
    ctx.fillText(row.sub, x + 34, yy + (compact ? 33 : 44));
    ctx.fillStyle = row.dim ? "rgba(243,233,210,0.45)" : GOLD;
    ctx.font = "700 19px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillText(row.right, x + w - 34, yy + (compact ? 22 : 26));
    ctx.textAlign = "left";
  });
  ctx.fillStyle = "rgba(243,233,210,0.75)";
  ctx.font = "15px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(footer, VIEW.w / 2, y + h - 18);
  ctx.textAlign = "left";
}

export function drawBanner(ctx, text, sub) {
  ctx.fillStyle = "rgba(8,12,26,0.45)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff8e8";
  ctx.font = "700 54px Georgia, serif";
  ctx.fillText(text, VIEW.w / 2, 330);
  ctx.fillStyle = INK;
  ctx.font = "20px Georgia, serif";
  ctx.fillText(sub, VIEW.w / 2, 374);
  ctx.textAlign = "left";
}
