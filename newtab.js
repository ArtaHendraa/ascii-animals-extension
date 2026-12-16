"use strict";

/* =========================================================================
   ASCII Animals New Tab
   Animals are procedural shapes sampled onto a coarse cell grid. Solid parts
   become tinted square cells, wispy parts (tentacles, antennae, trails)
   become monospace glyphs.
   ========================================================================= */

// ---------- small math helpers ----------

const TAU = Math.PI * 2;
const sq = (x) => x * x;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const ell = (u, v, cu, cv, ru, rv) => sq((u - cu) / ru) + sq((v - cv) / rv);
const angleDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

function hash2(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y, s) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s);
  const b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s);
  const d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// ---------- sampler output (reused to avoid allocations) ----------

const out = { r: 0, g: 0, b: 0, a: 1, ch: null, shine: 0 };

function hit(c, a = 1, shine = 0, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = null;
  out.shine = shine;
  return true;
}

function glyph(chars, c, a = 1, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = chars;
  out.shine = 0;
  return true;
}

const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
const WHITE = [240, 244, 255];

// sea turtle shell: scute centres as (u, |v|) pairs, the spine row then the side rows
const SCUTES = [3.0, 0, 1.1, 0, -0.8, 0, -2.8, 0, 2.0, 2.6, 0.1, 2.8, -1.9, 2.5];

/* =========================================================================
   Animals
   Each sampler works in sprite units: +u points the way the animal faces,
   v is lateral. `prep` runs once per frame per animal.
   Motion: `agility` is how quickly a turn builds up, `accel` how quickly speed
   follows, and `bend` (behind `pivot`) curves the body into its turns.
   ========================================================================= */

const ANIMALS = [
  {
    id: "butterflies",
    label: "Butterfly",
    swatch: [50, 135, 255],
    radius: 10,
    count: 14,
    speed: 5.2,
    turn: 3.2,
    agility: 6,
    accel: 5,
    phaseRate: 9,
    mode: "flow",
    hoverShy: true,
    direction: 30,
    spread: 0.3,
    trail: { chars: ".'`·", color: [90, 150, 255], life: 1.1, at: [[-4, 0]] },
    variants: [
      { wing: [50, 135, 255], inner: [24, 64, 170], edge: [12, 22, 56] },
      { wing: [92, 176, 255], inner: [38, 92, 200], edge: [16, 30, 70] },
      { wing: [42, 96, 236], inner: [20, 46, 140], edge: [10, 15, 46] },
    ],
    prep(e, sway, t) {
      const c = 0.5 + 0.5 * Math.cos(e.phase);
      e.f = 0.14 + 0.86 * Math.pow(c, 0.75);
      // bursts of quick flapping between lazier spells, with a little lift on each stroke
      e.phaseMod = 0.6 + 0.8 * vnoise(t * 0.7, 2.5, e.seed);
      e.speedMod = 0.8 + 0.35 * Math.max(0, Math.sin(e.phase));
      e.oy = -0.7 * Math.sin(e.phase - 0.8);
    },
    wobble(e, t) {
      return 0.55 * Math.sin(t * 1.7 + e.seed * 5) + 0.25 * Math.sin(t * 3.3 + e.seed);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, v, 5.0, 0, 1.15, 1.0) < 1) return hit([30, 40, 72]);
      if (av < 0.7 && u > -5.2 && u < 4.4) return hit([38, 50, 88]);
      if (u > 5.8 && u < 9.3) {
        const cv = 0.45 + (u - 5.8) * 0.5;
        if (Math.abs(av - cv) < 0.5) return glyph(u > 8.4 ? "o" : ".", [150, 180, 240], 0.9);
      }
      if (av < 0.6) return false;
      const w = (av - 0.6) / e.f;
      const d1 = sq((u - 0.8 - 0.42 * w) / 3.7) + sq((w - 4.4) / 4.7);
      const d2 = sq((u + 3.1 + 0.15 * w) / 3.1) + sq((w - 3.3) / 3.7);
      const d = Math.min(d1, d2);
      if (d >= 1) return false;
      const shade = 0.58 + 0.42 * e.f;
      if (d > 0.7) {
        if (vnoise(u * 1.1 + 3, w * 1.1, e.seed) > 0.7) return hit(WHITE, 1, 0, shade);
        return hit(P.edge, 1, 0, shade);
      }
      const c = w < 1.3 ? P.inner : mix(P.inner, P.wing, clamp((w - 1.3) / 2.4, 0, 1));
      return hit(c, 1, 0.35, shade);
    },
  },
  {
    id: "koi",
    label: "Koi",
    swatch: [244, 196, 44],
    radius: 15,
    count: 12,
    speed: 4.4,
    turn: 0.8,
    agility: 2.5,
    accel: 1.6,
    bend: 0.011,
    pivot: 5,
    phaseRate: 5,
    mode: "wander",
    feeds: true,
    retarget: [2.5, 6],
    direction: 0,
    spread: 0.9,
    trail: { chars: "~-~=", color: [150, 175, 210], life: 1.8, at: [[-10, 0]] },
    variants: [
      { base: [236, 232, 226], patch: [214, 48, 36], thr: 0.5 },
      { base: [236, 232, 226], patch: [205, 45, 35], thr: 0.55, dark: [30, 30, 34] },
      { base: [244, 196, 44], patch: [250, 150, 30], thr: 0.72 },
      { base: [240, 118, 38], patch: [255, 172, 72], thr: 0.68 },
      { base: [214, 220, 228], patch: [176, 186, 202], thr: 0.6 },
    ],
    prep(e, sway) {
      // the tail beats faster and wider as the koi speeds up, and the pectoral fins tuck in
      const pace = Math.min(e.spd, 2.4);
      e.amp = 1.3 * (0.35 + sway) * (0.55 + 0.4 * pace);
      e.phaseMod = 0.45 + 0.6 * pace;
      e.finOpen = clamp(1.25 - 0.35 * e.spd, 0.4, 1);
      e.finPaddle = 0.35 * Math.sin(e.phase * 0.5);
    },
    sample(u, v, e) {
      if (u < -12.6 || u > 8.4) return false;
      const P = e.pal;
      const tw = clamp((8 - u) / 20, 0, 1);
      // the wave runs from head to tail; a trace of it reaches the head as a gentle yaw
      const vv = v - e.amp * Math.sin(e.phase + u * 0.34) * (0.08 + tw * tw * 1.6);
      const av = Math.abs(vv);
      let hw = 0;
      if (u > 3.6) hw = 3.0 * Math.sqrt(Math.max(0, 1 - sq((u - 3.6) / 4.7)));
      else if (u > -8) hw = 0.75 + 2.25 * Math.pow((u + 8) / 11.6, 1.25);
      if (av < hw) {
        if (u > 5.5 && u < 6.9 && av > hw - 1.15 && av < hw - 0.2) return hit([22, 22, 26]);
        const n = vnoise(u * 0.3 + e.seed * 7, vv * 0.42, e.seed);
        let c = n > P.thr ? P.patch : P.base;
        if (P.dark && vnoise(u * 0.45, vv * 0.5 + 9, e.seed + 3) > 0.68) c = P.dark;
        const k = hw - av < 0.65 ? 0.78 : av < 0.5 ? 1.05 : 1;
        return hit(c, 1, 0.2, k);
      }
      const fin = mix(P.base, WHITE, 0.25);
      const fu = 1.6 + e.finPaddle;
      if (u > fu - 1.4 && u < fu + 1.8 && ell(u + (av - hw) * 0.45, av, fu, hw + 1.1 * e.finOpen, 1.3, 1.3 * e.finOpen) < 1) return hit(fin, 0.55);
      if (u <= -7.4) {
        const t = -7.4 - u;
        const fw = 0.55 + t * 0.72;
        if (av < fw && !(t > 3.7 && av < (t - 3.7) * 1.1)) return hit(fin, 0.62);
      }
      return false;
    },
  },
  {
    id: "jellyfish",
    label: "Jellyfish",
    swatch: [232, 56, 182],
    scale: 1.35,
    radius: 17,
    count: 9,
    speed: 3.2,
    turn: 0.6,
    agility: 2,
    accel: 3.5,
    bend: 0.008,
    pivot: 0,
    phaseRate: 2.6,
    mode: "flow",
    rippleChars: "°",
    onScare(e) {
      // start a fresh contraction right away
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.1;
    },
    direction: 0,
    spread: 0.12,
    trail: { chars: "°.o", color: [220, 120, 210], life: 1.4, at: [[-15, -2], [-15, 2]] },
    variants: [
      { bell: [232, 56, 182], core: [255, 172, 230], arm: [240, 112, 202] },
      { bell: [168, 78, 240], core: [226, 182, 255], arm: [190, 122, 250] },
      { bell: [255, 96, 142], core: [255, 192, 208], arm: [255, 132, 172] },
    ],
    prep(e) {
      const c = Math.pow(Math.max(0, Math.sin(e.phase)), 2);
      e.c = c;
      e.Rw = 5.4 * (1 - 0.2 * c);
      e.H = 4.6 * (1 + 0.18 * c);
      e.speedMod = 0.35 + 1.4 * c;
    },
    wobble(e, t) {
      return 0.18 * Math.sin(t * 0.4 + e.seed * 3);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u >= -0.5) {
        const d = sq(Math.max(u, 0) / e.H) + sq(v / e.Rw);
        if (d < 1) {
          if (u < 0 && ((Math.floor((v + 40) * 0.8) & 1) === 1)) return false;
          const glow = 1 + 0.35 * e.c;
          if (d < 0.32) return hit(P.core, 0.95, 0.2, glow);
          if (d > 0.78) return hit(P.bell, 0.95, 0, 0.72 * glow);
          return hit(P.bell, 0.95, 0.15, glow);
        }
        return false;
      }
      const depth = -u;
      if (depth > 16) return false;
      // waves run down the arms and tentacles, away from the bell
      const armW = 1.5 + 0.5 * Math.sin(e.phase * 0.8 - depth * 0.6);
      if (depth < 8.5 && av < armW * (1 - depth / 12)) return glyph("$§%&", P.arm, 0.95 - depth * 0.05);
      const pull = 1 - 0.12 * e.c;
      for (let k = -4.3; k <= 4.4; k += 2.15) {
        if (Math.abs(k) < 1) continue;
        const cx = k * pull + 0.9 * Math.sin(e.phase * 0.7 - depth * 0.42 + k) * (depth / 12);
        if (Math.abs(v - cx) < 0.6) return glyph("()|:", P.arm, 0.85 * (1 - depth / 16), 0.8);
      }
      return false;
    },
  },
  {
    id: "dragonflies",
    label: "Dragonfly",
    swatch: [50, 220, 120],
    radius: 13,
    count: 11,
    speed: 8,
    turn: 4,
    agility: 9,
    accel: 5,
    bend: 0.01,
    pivot: -1,
    phaseRate: 38,
    mode: "wander",
    hoverShy: true,
    retarget: [0.8, 2.6],
    direction: 60,
    spread: 0.55,
    trail: { chars: ".·", color: [120, 230, 170], life: 0.9, at: [[-12, 0]] },
    variants: [
      { body: [50, 220, 120], band: [24, 118, 90], eye: [30, 150, 110] },
      { body: [56, 200, 150], band: [20, 96, 80], eye: [24, 130, 100] },
      { body: [62, 170, 255], band: [24, 70, 150], eye: [40, 110, 200] },
    ],
    prep(e, sway, t) {
      e.beat = 0.8 + 0.2 * Math.cos(e.phase);
      const dart = 0.5 + 0.5 * Math.sin(t * 1.3 + e.seed * 9);
      e.speedMod = 0.12 + 1.7 * dart * dart;
      // a faint hovering shimmy while it idles
      const idle = 1 - dart;
      e.ox = 0.3 * idle * Math.sin(t * 6.3 + e.seed);
      e.oy = 0.3 * idle * Math.cos(t * 5.1 + e.seed * 2);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, v, 2.6, 0, 1.0, 1.5) < 1) return av > 0.5 ? hit(P.eye) : hit(P.body, 1, 0, 0.8);
      if (ell(u, v, 0.4, 0, 1.9, 1.15) < 1) return hit(P.body, 1, 0.2, 0.9);
      if (u < -1 && u > -12.5 && av < (u > -3 ? 0.62 : 0.5)) {
        return hit(((-u * 0.75) | 0) & 1 ? P.band : P.body, 1, 0.15);
      }
      if (av > 0.6) {
        const w = (av - 0.6) / e.beat;
        for (let k = 0; k < 2; k++) {
          const base = k ? -0.3 : 1.1;
          const tilt = k ? -0.12 : 0.22;
          const len = k ? 5.8 : 6.4;
          const perp = u - base - tilt * w;
          const d = sq((w - len * 0.5 - 0.2) / (len * 0.55)) + sq(perp / 1.15);
          if (d < 1) {
            if (w > len * 0.86 && Math.abs(perp) < 0.6) return hit([70, 84, 98], 0.9);
            return hit([196, 232, 255], d > 0.6 ? 0.55 : 0.38);
          }
        }
      }
      return false;
    },
  },
  {
    id: "frogs",
    label: "Frog",
    swatch: [104, 184, 76],
    radius: 11,
    count: 10,
    speed: 3.4,
    turn: 2,
    agility: 6,
    accel: 14,
    phaseRate: 3.2,
    mode: "wander",
    hops: true,
    rippleChars: "o°",
    onScare(e) {
      // kick off a leap immediately
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.05;
    },
    retarget: [2, 5],
    direction: 0,
    spread: 1,
    trail: { chars: "o°.", color: [120, 190, 150], life: 1.5, at: [[-6, 0]] },
    variants: [
      { skin: [104, 184, 76], spot: [52, 110, 40], eye: [196, 224, 112] },
      { skin: [150, 170, 70], spot: [82, 96, 36], eye: [214, 214, 120] },
      { skin: [72, 170, 130], spot: [30, 100, 80], eye: [170, 226, 160] },
    ],
    prep(e, sway, t) {
      // phase 0..π is a leap, π..2π a rest of varying length
      const p = ((e.phase % TAU) + TAU) % TAU;
      if (p < Math.PI) {
        const air = p / Math.PI;
        const arc = Math.sin(Math.PI * air);
        e.ext = Math.sin(Math.PI * Math.pow(air, 0.55)); // legs kick out at take-off and fold before landing
        e.speedMod = 2.2 * Math.pow(arc, 0.35);
        e.pop = 0.16 * arc; // rises toward the viewer mid-leap
        e.turnMod = 0.15;
        e.phaseMod = 1.2;
      } else {
        e.ext = 0;
        e.speedMod = 0;
        e.pop = 0;
        e.phaseMod = 0.3 + 0.9 * vnoise(t * 0.5, 1.5, e.seed);
      }
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, av, 3.1, 1.85, 1.0, 1.0) < 1) {
        if (ell(u, av, 3.25, 2.0, 0.48, 0.48) < 1) return hit([16, 22, 16]);
        return hit(P.eye);
      }
      const rv = 3.0 * (1 - 0.28 * Math.max(0, (u - 0.4) / 4.6));
      if (ell(u, v, 0.4, 0, 4.6, rv) < 1) {
        if (vnoise(u * 0.55 + 4, v * 0.55, e.seed) > 0.68) return hit(P.spot);
        return hit(P.skin, 1, 0.15, av < 0.6 ? 1.08 : 1);
      }
      const x = e.ext;
      const kx = lerp(-1.2, -5.2, x);
      const ky = lerp(4.8, 3.4, x);
      const fx = lerp(-4.4, -9.8, x);
      const fy = lerp(4.6, 2.9, x);
      if (segDist(u, av, -2.6, 2.0, kx, ky) < 0.95 || segDist(u, av, kx, ky, fx, fy) < 0.7) return hit(P.skin, 1, 0, 0.84);
      if (ell(u, av, fx - 0.6, fy, 1.3, 1.1) < 1) return hit(P.skin, 0.9, 0, 0.72);
      const hx = lerp(3.8, 3.2, x);
      const hy = lerp(4.2, 4.4, x);
      if (segDist(u, av, 2.0, 2.3, hx, hy) < 0.55) return hit(P.skin, 1, 0, 0.84);
      return false;
    },
  },
  {
    id: "cranes",
    label: "Crane",
    swatch: [214, 220, 238],
    scale: 1.15,
    radius: 15,
    count: 8,
    speed: 5.5,
    turn: 0.5,
    agility: 1.8,
    accel: 2,
    phaseRate: 3.4,
    mode: "flow",
    direction: 315,
    spread: 0.12,
    trail: { chars: "'`.", color: [190, 200, 225], life: 1.0, at: [[-9, 0]] },
    variants: [
      { white: [226, 230, 240], black: [44, 46, 54], feather: [78, 82, 96], crown: [222, 42, 42] },
      { white: [214, 220, 238], black: [50, 54, 62], feather: [88, 92, 106], crown: [210, 52, 52] },
      { white: [172, 180, 196], black: [64, 68, 78], feather: [98, 104, 120], crown: [200, 56, 56] },
    ],
    prep(e, sway, t) {
      e.f = 0.55 + 0.45 * Math.cos(e.phase);
      e.span = 3.5 + 9.5 * e.f;
      // unhurried strokes that drift in and out of step, and a lift on each downstroke
      e.phaseMod = 0.55 + 0.6 * vnoise(t * 0.25, 3.5, e.seed);
      e.oy = -0.45 * Math.sin(e.phase - 0.6);
    },
    wobble(e, t) {
      return 0.08 * Math.sin(t * 0.5 + e.seed * 2);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u > 9.0 && u < 10.8 && av < 0.34) return hit([196, 186, 136]);
      if (ell(u, v, 8.3, 0, 0.95, 0.78) < 1) return u > 8.3 && av < 0.42 ? hit(P.crown) : hit(P.black);
      if (u > 2.3 && u <= 8.3 && av < 0.5) return hit(u > 4.6 ? P.black : P.white);
      if (ell(u, v, -1, 0, 3.8, 1.45) < 1) return hit(P.white, 1, 0.1);
      if (u < -4.4 && u > -6.0 && av < 0.9) return hit(P.black);
      if (u <= -5.6 && u > -10.5 && Math.abs(av - 0.45) < 0.32) return glyph(":|", [130, 130, 136], 0.8);
      if (av >= 1.1 && av < 1.1 + e.span) {
        const w = av - 1.1;
        const s = w / e.span;
        const uf = 1.5 - 1.7 * s - (s > 0.82 ? sq((s - 0.82) * 9) * 0.5 : 0);
        const ub = -2.5 - 1.0 * s + (s > 0.74 ? sq((s - 0.74) * 6.5) : 0);
        if (u < uf && u > ub) {
          if (u - ub < 0.55 && ((w * 1.4) | 0) & 1) return false;
          const shade = 0.72 + 0.28 * e.f;
          if (s > 0.84 || (s < 0.74 && u - ub < (uf - ub) * 0.4)) return hit(P.feather, 1, 0, shade);
          return hit(P.white, 1, 0.1, shade);
        }
      }
      return false;
    },
  },
  {
    id: "crabs",
    label: "Crab",
    swatch: [204, 82, 52],
    scale: 1.2,
    radius: 11,
    count: 10,
    speed: 2.8,
    turn: 2,
    agility: 6,
    accel: 6,
    phaseRate: 14,
    mode: "wander",
    hoverShy: true,
    rippleChars: ":.",
    retarget: [2, 6],
    direction: 90,
    spread: 1,
    facing: Math.PI / 2,
    trail: { chars: ":.;", color: [200, 160, 120], life: 1.6, at: [[0, -5], [0, 5]] },
    variants: [
      { shell: [204, 82, 52], dark: [120, 40, 26], claw: [226, 110, 70] },
      { shell: [226, 124, 48], dark: [140, 64, 26], claw: [240, 150, 80] },
      { shell: [170, 56, 50], dark: [96, 28, 26], claw: [200, 84, 70] },
    ],
    prep(e, sway, t) {
      // ease between scuttling and standing still instead of switching
      const w = clamp((Math.sin(t * 0.7 + e.seed * 11) + 0.4) / 1.1, 0, 1);
      e.walk = e.scared > 0 ? 1 : w * w * (3 - 2 * w);
      e.speedMod = 1.3 * e.walk;
      e.phaseMod = e.walk;
      e.open = 0.5 + 0.5 * Math.sin(t * 1.7 + e.seed * 4);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      const d = ell(u, v, 0, 0, 3.0, 5.0);
      if (d < 1 && u < 3.0) {
        if (vnoise(u * 0.7, v * 0.7 + 5, e.seed) > 0.72) return hit(P.dark);
        if (d > 0.75) return hit(mix(P.shell, P.dark, 0.45));
        return hit(P.shell, 1, 0.15, u > 1 && av < 2 ? 1.15 : 1);
      }
      if (u >= 3.0 && u < 4.4 && Math.abs(av - 1.3) < 0.4) return u > 3.8 ? hit([20, 20, 20]) : hit(P.dark);
      if (segDist(u, av, 2.2, 3.0, 4.2, 4.0) < 0.7) return hit(P.claw, 1, 0, 0.9);
      if (ell(u, av, 5.6, 4.1, 1.9, 1.5) < 1) {
        if (u > 5.9 && Math.abs(av - 4.1) < 0.5 * e.open) return false;
        return hit(P.claw, 1, 0.2);
      }
      const side = v > 0 ? 0 : Math.PI;
      for (let i = 0; i < 4; i++) {
        const ub = 1.0 - i * 1.2;
        const ab = 4.5 - Math.abs(i - 1.5) * 0.2;
        const jig = 0.6 * Math.sin(e.phase + i * 1.9 + side);
        const ku = ub * 1.3 + 0.3 + jig * 0.5;
        const ut = ub * 1.85 - 0.6 + jig;
        if (segDist(u, av, ub, ab, ku, 7.3) < 0.5) return hit(P.shell, 1, 0, 0.85);
        if (segDist(u, av, ku, 7.3, ut, 9.8) < 0.45) return hit(P.dark, 1, 0, 1.15);
      }
      return false;
    },
  },
  {
    id: "mantas",
    label: "Manta ray",
    swatch: [70, 160, 220],
    scale: 1.25,
    radius: 18,
    count: 6,
    speed: 3.4,
    turn: 0.5,
    agility: 1.8,
    accel: 2,
    bend: 0.02,
    pivot: -5,
    phaseRate: 2.1,
    mode: "flow",
    rippleChars: "~",
    direction: 60,
    spread: 0.35,
    trail: { chars: "°o.", color: [140, 190, 230], life: 1.6, at: [[-16, 0]] },
    variants: [
      { top: [52, 110, 196], deep: [22, 46, 112], mark: [214, 232, 250], tail: [140, 176, 226] },
      { top: [96, 84, 206], deep: [44, 34, 118], mark: [228, 218, 255], tail: [172, 164, 232] },
      { top: [38, 148, 168], deep: [16, 70, 94], mark: [206, 246, 238], tail: [130, 196, 206] },
    ],
    prep(e) {
      // wingtips dip out of view at the bottom of each stroke and trail behind it
      e.span = 12.5 * (0.8 + 0.2 * Math.cos(e.phase));
      e.curl = Math.sin(e.phase);
      e.shade = 0.82 + 0.18 * Math.cos(e.phase);
      e.speedMod = 0.8 + 0.35 * (0.5 + 0.5 * Math.sin(e.phase - 1));
    },
    wobble(e, t) {
      return 0.22 * Math.sin(t * 0.31 + e.seed * 3) + 0.12 * Math.sin(t * 0.73 + e.seed);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      // cephalic fins curl forward either side of the mouth
      if (ell(u, av, 6.4, 1.7, 1.3, 0.55) < 1) return hit(P.deep, 1, 0, 1.15);
      const s = av / e.span;
      if (s < 1) {
        const lag = 1.3 * s * s * e.curl;
        const uf = 5.6 - 6.2 * Math.pow(s, 1.4) - lag;
        const ub = -6 + 7.2 * s - 1.8 * s * s * s - lag;
        if (u < uf && u > ub) {
          if (ell(u, av, 4.0, 2.1, 0.45, 0.45) < 1) return hit([14, 18, 30]);
          if (av < 1.1 && u > 4.6) return hit(P.deep);
          // pale chevrons on the shoulders, just behind the leading edge
          if (s > 0.1 && s < 0.5 && uf - u < 1.7 && u > -1 && vnoise(u * 0.8, av * 0.8, e.seed) > 0.3) return hit(P.mark, 1, 0.2, e.shade);
          if (Math.min(uf - u, u - ub) < 0.55) return hit(P.deep, 1, 0, 0.85 * e.shade);
          const c = mix(P.top, P.deep, clamp(s * 1.2 - 0.15, 0, 1));
          return hit(c, 1, s < 0.3 ? 0.25 : 0.1, e.shade * (s < 0.18 ? 1.1 : 1));
        }
      }
      if (ell(u, av, -6, 1.3, 1.0, 0.6) < 1) return hit(P.deep);
      // a long whip of a tail, wispy toward the tip
      if (u < -5 && u > -17) {
        const t = (-5 - u) / 12;
        const tv = v - 0.7 * Math.sin(e.phase * 0.8 + u * 0.3) * t * t;
        if (Math.abs(tv) < 0.5 - 0.15 * t) return t < 0.3 ? hit(P.deep, 1, 0, 0.9) : glyph("~-", P.tail, 0.85 - 0.45 * t);
      }
      return false;
    },
  },
  {
    id: "turtles",
    label: "Sea turtle",
    swatch: [214, 160, 84],
    scale: 1.45,
    radius: 13,
    count: 6,
    speed: 2.4,
    turn: 0.6,
    agility: 2,
    accel: 2.5,
    phaseRate: 2.3,
    mode: "wander",
    rippleChars: "o°",
    onScare(e) {
      // start a power stroke right away
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.05;
    },
    retarget: [4, 9],
    direction: 0,
    spread: 0.8,
    trail: { chars: "°o.", color: [150, 200, 210], life: 1.7, at: [[-6, -2.6], [-6, 2.6]] },
    variants: [
      { shell: [108, 92, 54], scute: [196, 156, 84], seam: [52, 40, 24], skin: [184, 178, 136], scale: [92, 88, 58] },
      { shell: [128, 66, 34], scute: [226, 166, 82], seam: [62, 30, 18], skin: [196, 172, 124], scale: [104, 76, 46] },
      { shell: [84, 108, 72], scute: [158, 182, 110], seam: [36, 50, 32], skin: [170, 186, 146], scale: [74, 92, 62] },
    ],
    prep(e) {
      const s = Math.sin(e.phase);
      // front flippers sweep back on the power stroke, then feather edge-on to come forward
      const sweep = 0.5 - 0.5 * Math.cos(e.phase);
      const fa = lerp(0.45, 2.1, sweep);
      e.fc = Math.cos(fa);
      e.fs = Math.sin(fa);
      e.flat = 0.7 + 0.3 * Math.max(0, s);
      const ra = 2.45 + 0.25 * Math.sin(e.phase + 1);
      e.rc = Math.cos(ra);
      e.rs = Math.sin(ra);
      e.speedMod = 0.45 + 1.1 * sq(Math.max(0, s));
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      // carapace: an oval tapering toward the back, tiled with scutes
      const d = ell(u, v, 0, 0, 5.4, u < 0 ? 4.1 * (1 - 0.25 * sq(u / 5.4)) : 4.1);
      if (d < 1) {
        if (d > 0.8) {
          const a = Math.atan2(av, u) * 3.6;
          return a - Math.floor(a) < 0.16 ? hit(P.seam) : hit(P.shell, 1, 0, 0.85);
        }
        let d1 = 99;
        let d2 = 99;
        for (let n = 0; n < SCUTES.length; n += 2) {
          const dd = Math.hypot(u - SCUTES[n], av - SCUTES[n + 1]);
          if (dd < d1) {
            d2 = d1;
            d1 = dd;
          } else if (dd < d2) d2 = dd;
        }
        if (d2 - d1 < 0.32) return hit(P.seam);
        return hit(mix(P.scute, P.shell, clamp(d1 / 2, 0, 1)), 1, 0.25);
      }
      // head and neck, swaying a little with each stroke
      const hv = v - 0.25 * Math.sin(e.phase);
      const ah = Math.abs(hv);
      if (u > 4.6 && u < 6.2 && ah < 1.0) return hit(P.skin, 1, 0, 0.85);
      if (ell(u, hv, 7.0, 0, 1.6, 1.25) < 1) {
        if (ell(u, ah, 7.5, 0.8, 0.4, 0.35) < 1) return hit([20, 22, 18]);
        return vnoise(u * 1.2, hv * 1.2, e.seed) > 0.62 ? hit(P.scale) : hit(P.skin, 1, 0.15);
      }
      // front flippers: long paddles, broadest near the middle and curved back toward the tail
      const fx = u - 2.6;
      const fy = av - 3.0;
      const along = fx * e.fc + fy * e.fs;
      if (along > 0 && along < 8) {
        const perp = -fx * e.fs + fy * e.fc - 0.045 * along * along;
        const w = e.flat * (0.4 + 1.3 * Math.sin(Math.PI * Math.pow(along / 8, 0.8)));
        if (Math.abs(perp) < w) {
          if (perp < -w * 0.45) return hit(P.skin, 1, 0, 1.12);
          return vnoise(along * 1.1, perp * 1.1 + 3, e.seed) > 0.6 ? hit(P.scale) : hit(P.skin, 1, 0.1, 0.92);
        }
      }
      // small rear flippers that steer
      const rx = u + 4.2;
      const ry = av - 2.2;
      const ra = rx * e.rc + ry * e.rs;
      if (ra > 0 && ra < 3.4 && Math.abs(-rx * e.rs + ry * e.rc) < 0.95 * (1 - 0.45 * (ra / 3.4))) return hit(P.skin, 1, 0, 0.82);
      if (u < -5 && u > -6.6 && av < 0.45) return hit(P.skin, 1, 0, 0.75);
      return false;
    },
  },
  {
    id: "fireflies",
    label: "Firefly",
    swatch: [214, 240, 110],
    scale: 1.3,
    radius: 9,
    count: 26,
    speed: 1.8,
    turn: 1.8,
    agility: 3,
    accel: 3,
    phaseRate: 1.5,
    mode: "wander",
    curious: true,
    pose: Math.PI / 2, // portrait phase: lantern fully lit
    rippleChars: "*·",
    retarget: [1.2, 3.5],
    direction: 0,
    spread: 1,
    trail: { chars: "·.", color: [200, 230, 130], life: 1.2, at: [[-2, 0]] },
    variants: [
      { glow: [214, 255, 120], body: [46, 38, 30], head: [150, 74, 52] },
      { glow: [255, 204, 96], body: [50, 36, 28], head: [160, 70, 50] },
      { glow: [150, 232, 255], body: [34, 40, 48], head: [130, 96, 88] },
    ],
    prep(e, sway, t) {
      // each keeps its own slow rhythm of short flashes; a tap makes them all flare at once
      const b = Math.max(0, Math.sin(e.phase));
      e.glow = Math.max(0.1 + 0.9 * b * b * b, Math.min(1, e.scared * 1.4));
      e.lamp = mix(e.pal.body, e.pal.glow, 0.2 + 0.8 * e.glow);
      // a slow hovering bob
      e.ox = 0.5 * Math.sin(t * 0.9 + e.seed);
      e.oy = 0.8 * Math.sin(t * 1.3 + e.seed * 2);
    },
    sample(u, v, e) {
      const P = e.pal;
      const g = e.glow;
      if (ell(u, v, 1.5, 0, 0.6, 0.55) < 1) return hit(P.head);
      if (ell(u, v, -1.8, 0, 0.95, 0.65) < 1) return hit(e.lamp, 1, 0.4 * g, 1 + 0.3 * g);
      if (ell(u, v, 0, 0, 1.4, 0.8) < 1) return hit(P.body);
      // a soft halo around the lantern, with a few sparks at its edge
      const r = Math.hypot(u + 1.8, v);
      const hr = 1.5 + 4.5 * g;
      if (r < hr) return hit(P.glow, sq(1 - r / hr) * g * 0.85);
      const av = Math.abs(v);
      if (av > 0.8 && av < 2.3 && u > -1 && u < 1.1) return hit([190, 200, 220], 0.12);
      if (g > 0.35 && r < hr + 1.5 && vnoise(u * 1.8 + e.phase * 3, v * 1.8, e.seed) > 0.64) return glyph("·.'", P.glow, (g - 0.3) * 0.8);
      return false;
    },
  },
];

const ANIMAL_BY_ID = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

/* =========================================================================
   Settings
   ========================================================================= */

const STORAGE_KEY = "asciiNewtab.v1";

function defaultTune() {
  return Object.fromEntries(ANIMALS.map((a) => [a.id, { direction: a.direction, spread: a.spread }]));
}

const DEFAULTS = {
  animal: "butterflies",
  name: "",
  clock24: false,
  suggest: true, // complete what's typed in the search bar with Google's suggestions
  notes: true,
  tabTitle: "", // empty keeps "New Tab"
  tabIcon: "default", // default | animal | emoji | image
  tabEmoji: "🦋",
  tabEmojiBg: true,
  tabEmojiColor: "#141a26",
  shortcuts: true,
  density: 1,
  speed: 1,
  size: 1,
  depth: 0.6,
  sway: 0.5,
  cell: 9,
  trails: true,
  bokeh: true,
  // glass: the search bar, tiles, buttons and panels
  glassRim: 0.7, // the bright edge
  glassFrost: 12, // px of blur
  glassTint: 0.3,
  glassVersion: 2, // raised when the glass look changes, so older saves move to the new defaults
  random: false,
  reach: 220,
  scare: 1,
  tune: defaultTune(),
  // shortcut tiles: placement
  scPos: "below", // below | above | top | bottom | left | right | top-left | top-right | bottom-left | bottom-right
  scX: 0,
  scY: 0,
  scCols: 8,
  scGap: 16,
  // shortcut tiles: look
  scShape: "squircle",
  scSize: 48,
  scIcon: 0.5, // icon size as a share of the tile
  scBg: "#10131b",
  scBgAlpha: 0.3,
  scBlur: 10,
  scShadow: 0.5,
  scBorder: 0,
  scBorderAlpha: 0.09,
  scBorderColor: "#ffffff",
  scOpacity: 1,
  scGray: false,
  scHover: 1.08, // how much a tile grows under the pointer; 1 is not at all
  scAddTile: true,
  // shortcut tiles: label
  scLabel: "below", // below | right | hidden
  scFont: "sans", // sans | mono
  scLabelSize: 11.5,
  scLabelWidth: 76,
  scLabelColor: "#e6eaf2",
  scLabelBg: false,
  links: [], // the shortcuts: [{ id, title, url, icon: "auto" | "text" | "image", glyph, color }], added by the user
  savedAt: 0,
};

const MAX_LINKS = 24;

let settings = structuredClone(DEFAULTS);

const hasChromeStorage = typeof chrome !== "undefined" && chrome.storage && chrome.storage.sync;

const newId = () => Math.random().toString(36).slice(2, 10);

// saved settings over the defaults, so settings added in later versions get their default
// the glass defaults of earlier versions (frosted tiles, then liquid glass): settings still on these
// move to the new defaults
const OLD_GLASS = [
  { scBgAlpha: 0.55, scBlur: 10, scShadow: 0.6, scBorder: 1 },
  { scBgAlpha: 0.16, scBlur: 1, scShadow: 0.45, glassFrost: 1, glassTint: 0.14 },
];

function mergeSettings(saved) {
  const next = { ...structuredClone(DEFAULTS), ...saved, tune: { ...defaultTune(), ...(saved.tune || {}) } };
  if ((saved.glassVersion || 0) < DEFAULTS.glassVersion) {
    for (const old of OLD_GLASS) for (const k in old) if (next[k] === old[k]) next[k] = DEFAULTS[k];
    next.glassVersion = DEFAULTS.glassVersion;
  }
  delete next.glassRefract; // the liquid glass's settings, gone with it
  delete next.glassFringe;
  if (!ANIMAL_BY_ID[next.animal]) next.animal = DEFAULTS.animal;
  const links = Array.isArray(next.links) ? next.links : [];
  next.links = links
    .filter((l) => l && typeof l.url === "string")
    .map((l) => ({ id: l.id || newId(), title: l.title || "", url: l.url, icon: l.icon || "auto", glyph: l.glyph || "", color: l.color || "" }));
  return next;
}

async function loadSettings() {
  let saved = null;
  try {
    if (hasChromeStorage) {
      const [synced, local] = await Promise.all([chrome.storage.sync.get(STORAGE_KEY), chrome.storage.local.get(STORAGE_KEY)]);
      const a = synced[STORAGE_KEY];
      const b = local[STORAGE_KEY];
      // the local copy is newer when sync refused a write (its size and rate limits)
      saved = a && b ? ((b.savedAt || 0) > (a.savedAt || 0) ? b : a) : a || b || null;
    } else {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    }
  } catch {
    saved = null;
  }
  if (saved && typeof saved === "object") {
    settings = mergeSettings(saved);
    // links from older versions have no id yet: store the new ones so every tab agrees on them
    if (Array.isArray(saved.links) && saved.links.some((l) => l && !l.id)) saveSettings();
  }
}

let saveTimer = 0;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    settings.savedAt = Date.now();
    try {
      if (hasChromeStorage) {
        chrome.storage.local.set({ [STORAGE_KEY]: settings });
        chrome.storage.sync.set({ [STORAGE_KEY]: settings }).catch(() => {});
      } else localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage is best effort */
    }
  }, 300);
}

/* ---------- uploaded images (tab icon, shortcut icons) ---------- */

// kept in chrome.storage.local next to the synced settings: images are too big for sync
const MEDIA_KEY = "asciiNewtab.media";
let media = {}; // { tab: dataUrl, "link:<id>": dataUrl }

async function loadMedia() {
  try {
    if (hasChromeStorage) media = (await chrome.storage.local.get(MEDIA_KEY))[MEDIA_KEY] || {};
    else media = JSON.parse(localStorage.getItem(MEDIA_KEY) || "{}") || {};
  } catch {
    media = {};
  }
}

function saveMedia() {
  try {
    if (hasChromeStorage) chrome.storage.local.set({ [MEDIA_KEY]: media });
    else localStorage.setItem(MEDIA_KEY, JSON.stringify(media));
  } catch {
    /* storage is best effort */
  }
}

// a picked image file as a small square PNG, cropped to its centre
function readImage(file, size = 96) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || size;
      const h = img.naturalHeight || size;
      const s = Math.min(w, h);
      const c = document.createElement("canvas");
      c.width = c.height = size;
      c.getContext("2d").drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("not an image"));
    };
    img.src = url;
  });
}

function pickImage(onPicked) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      onPicked(await readImage(file));
    } catch {
      /* not an image: nothing changes */
    }
  });
  input.click();
}

/* =========================================================================
   Renderer
   ========================================================================= */

const world = document.getElementById("world");
const bokehCanvas = document.getElementById("bokeh");
const ctx = world.getContext("2d", { alpha: false });
const bctx = bokehCanvas.getContext("2d");

const BG = [13, 16, 22];
const BG_PACKED = (255 << 24) | (BG[2] << 16) | (BG[1] << 8) | BG[0];
const GRID_LINE = "rgba(5, 6, 9, 0.94)";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const R = {
  dpr: 1,
  W: 0,
  H: 0,
  cell: 9,
  cols: 0,
  rows: 0,
  line: 1,
  lo: document.createElement("canvas"),
  loCtx: null,
  img: null,
  buf: null,
  blo: document.createElement("canvas"),
  bloCtx: null,
  bimg: null,
  bbuf: null,
  overlay: document.createElement("canvas"),
  occ: null,
  tLife: null,
  tChar: null,
  tCol: null,
  font: "",
};
R.loCtx = R.lo.getContext("2d");
R.bloCtx = R.blo.getContext("2d");

function resize() {
  R.dpr = window.devicePixelRatio || 1;
  R.W = Math.round(window.innerWidth * R.dpr);
  R.H = Math.round(window.innerHeight * R.dpr);
  R.cell = Math.max(4, Math.round(settings.cell * R.dpr));
  R.line = Math.max(1, Math.round(R.dpr));
  R.cols = Math.ceil(R.W / R.cell) + 1;
  R.rows = Math.ceil(R.H / R.cell) + 1;

  for (const c of [world, bokehCanvas]) {
    c.width = R.W;
    c.height = R.H;
  }

  R.lo.width = R.blo.width = R.cols;
  R.lo.height = R.blo.height = R.rows;
  R.img = R.loCtx.createImageData(R.cols, R.rows);
  R.buf = new Uint32Array(R.img.data.buffer);
  R.bimg = R.bloCtx.createImageData(R.cols, R.rows);
  R.bbuf = new Uint32Array(R.bimg.data.buffer);

  const n = R.cols * R.rows;
  R.occ = new Int16Array(n);
  R.tLife = new Float32Array(n);
  R.tChar = new Uint8Array(n);
  R.tCol = new Uint8Array(n * 3);

  R.font = `600 ${Math.round(R.cell * 1.02)}px "Geist Mono", ui-monospace, monospace`;
  drawOverlay();
}

function drawOverlay() {
  const o = R.overlay;
  o.width = R.W;
  o.height = R.H;
  const g = o.getContext("2d");
  g.clearRect(0, 0, R.W, R.H);
  g.fillStyle = GRID_LINE;
  for (let i = 0; i <= R.cols; i++) g.fillRect(i * R.cell, 0, R.line, R.H);
  for (let j = 0; j <= R.rows; j++) g.fillRect(0, j * R.cell, R.W, R.line);
  const rg = g.createRadialGradient(R.W / 2, R.H * 0.45, Math.min(R.W, R.H) * 0.2, R.W / 2, R.H * 0.5, Math.hypot(R.W, R.H) * 0.62);
  rg.addColorStop(0, "rgba(0,0,0,0)");
  rg.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = rg;
  g.fillRect(0, 0, R.W, R.H);
}

/* ---------- entities ---------- */

let entities = [];
let bokehs = [];
let seedCounter = 1;
let simTime = 0;
let current = DEFAULTS.animal; // the animal shown in this tab (can differ from the saved pick in random mode)
const pointer = { x: -1e9, y: -1e9, active: false };
const foods = []; // koi pellets: { x, y, vx, vy, age, life, tint }
const ripples = []; // tap feedback: { x, y, age, dur, maxR, chars, color }

function scaleFor(e) {
  const far = 1 - settings.depth * 0.62;
  return settings.size * (e.A.scale || 1) * lerp(far, 1.12, e.z) * (e.bokeh ? 1.7 : 1) * (1 + e.pop);
}

function makeEntity(A, opts = {}) {
  const tune = settings.tune[A.id];
  const dirRad = ((tune.direction - 90) * Math.PI) / 180;
  const e = {
    A,
    x: opts.x ?? rand(0, R.W),
    y: opts.y ?? rand(0, R.H),
    z: opts.z ?? Math.pow(Math.random(), 0.85),
    seed: (seedCounter++ * 2654435761) >>> 16,
    pal: pick(A.variants),
    phase: rand(0, TAU),
    rateMul: rand(0.85, 1.15),
    speedMul: rand(0.75, 1.25),
    baseOff: rand(-1, 1),
    heading: 0,
    target: 0,
    retargetAt: 0,
    fade: opts.fade ?? 0,
    leaving: false,
    bokeh: !!opts.bokeh,
    speedMod: 1,
    phaseMod: 1,
    turnMod: 1,
    spd: 1, // eased speed factor that follows speedMod * boost
    turnRate: 0, // eased angular velocity, rad/s
    bend: 0,
    ox: 0, // drawing offset in sprite units (bobbing, hovering)
    oy: 0,
    pop: 0, // extra scale, e.g. a frog mid-leap
    lastTrail: -1,
    trailFlip: 0,
    scared: 0,
    scareX: 0,
    scareY: 0,
  };
  e.heading = e.target = dirRad + (A.mode === "flow" ? e.baseOff * Math.PI * tune.spread * 0.35 : rand(-1, 1) * Math.PI * tune.spread);
  return e;
}

function desiredCount(A) {
  const area = (window.innerWidth * window.innerHeight) / (1440 * 900);
  return Math.max(1, Math.round(A.count * settings.density * clamp(area, 0.35, 2.2)));
}

function syncPopulation(initial = false) {
  const A = ANIMAL_BY_ID[current];
  const live = entities.filter((e) => !e.leaving && e.A === A);
  const want = desiredCount(A);
  if (live.length < want) {
    for (let i = live.length; i < want; i++) entities.push(makeEntity(A, { fade: initial ? 1 : 0 }));
  } else if (live.length > want) {
    live.slice(want).forEach((e) => (e.leaving = true));
  }
  const bWant = settings.bokeh && !reducedMotion.matches ? 2 : 0;
  bokehs = bokehs.filter((b) => b.A === A || b.fade > 0);
  bokehs.forEach((b) => {
    if (b.A !== A) b.leaving = true;
  });
  const liveB = bokehs.filter((b) => !b.leaving);
  for (let i = liveB.length; i < bWant; i++) bokehs.push(makeEntity(A, { bokeh: true, z: 1, fade: initial ? 1 : 0 }));
  liveB.slice(bWant).forEach((b) => (b.leaving = true));
}

function showAnimal(id) {
  if (!ANIMAL_BY_ID[id] || id === current) return false;
  current = id;
  entities.forEach((e) => (e.leaving = true));
  bokehs.forEach((b) => (b.leaving = true));
  foods.length = 0;
  syncPopulation();
  if (settings.tabIcon === "animal") updateTab();
  return true;
}

function switchAnimal(id) {
  if (!showAnimal(id)) return;
  settings.animal = id;
  rememberShown(id);
  saveSettings();
}

/* ---------- taps: feeding and startling ---------- */

function tapReach() {
  return settings.reach * R.dpr;
}

function addRipple(x, y, opts = {}) {
  ripples.push({ x, y, age: 0, dur: opts.dur ?? 0.9, maxR: opts.maxR ?? 6, chars: opts.chars ?? "·", color: opts.color ?? [200, 210, 230] });
  if (ripples.length > 24) ripples.shift();
}

function tap(x, y) {
  const A = ANIMAL_BY_ID[current];
  const pale = mix(A.swatch, WHITE, 0.55);

  if (A.feeds) {
    const n = 6 + ((Math.random() * 4) | 0);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const r = Math.sqrt(Math.random()) * 2.6 * R.cell;
      const s = rand(0.3, 1.2) * R.cell;
      foods.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: rand(14, 18), tint: rand(0.85, 1.12) });
    }
    while (foods.length > 80) foods.shift();
    addRipple(x, y, { dur: 1.3, maxR: 7, chars: "~", color: [150, 185, 220] });
    return;
  }

  const reach = tapReach();
  for (const e of entities) {
    if (e.leaving) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const lim = reach + A.radius * scaleFor(e) * R.cell;
    if (d > lim) continue;
    const s = 0.45 + 0.55 * (1 - d / lim);
    e.scared = Math.max(e.scared, s);
    e.scareX = dx / d;
    e.scareY = dy / d;
    if (A.onScare) A.onScare(e);
  }
  addRipple(x, y, { dur: 0.75, maxR: Math.max(4, (reach / R.cell) * 0.45), chars: A.rippleChars || "·", color: pale });
}

/* ---------- simulation ---------- */

function step(dt) {
  const motion = reducedMotion.matches ? 0.3 : 1;
  const sp = settings.speed * motion;
  simTime += dt * motion;
  const t = simTime;
  const all = entities.concat(bokehs);
  const reachPx = tapReach();

  // pellets drift apart a little, then sit and slowly dissolve
  for (const f of foods) {
    f.age += dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vx *= Math.pow(0.12, dt);
    f.vy *= Math.pow(0.12, dt);
  }
  for (let i = foods.length - 1; i >= 0; i--) if (foods[i].age > foods[i].life || foods[i].eaten) foods.splice(i, 1);

  for (const r of ripples) r.age += dt;
  while (ripples.length && ripples[0].age > ripples[0].dur) ripples.shift();

  for (const e of all) {
    const A = e.A;
    const tune = settings.tune[A.id];
    const dirRad = ((tune.direction - 90) * Math.PI) / 180;

    e.fade = e.leaving ? Math.max(0, e.fade - dt / 0.6) : Math.min(1, e.fade + dt / 0.9);
    if (e.scared > 0) e.scared = Math.max(0, e.scared - dt / 1.4);
    const scare = e.scared * settings.scare;

    e.speedMod = 1;
    e.phaseMod = 1;
    e.turnMod = 1;
    A.prep(e, settings.sway, t);
    if (scare > 0) {
      // hoppers flee by leaping sooner, not by sliding along the ground
      if (!A.hops) e.speedMod = Math.max(e.speedMod, 0.9);
      e.phaseMod = Math.max(e.phaseMod, 1) * (1 + scare * 1.6);
    }
    e.phase += dt * A.phaseRate * e.rateMul * e.phaseMod * (0.55 + 0.45 * sp);

    // where does it want to go?
    if (A.mode === "flow") {
      e.target = dirRad + e.baseOff * Math.PI * tune.spread * 0.35 + (A.wobble ? A.wobble(e, t) * (0.4 + settings.sway * 1.2) : 0);
    } else if (t >= e.retargetAt) {
      e.target = dirRad + rand(-1, 1) * Math.PI * tune.spread;
      e.retargetAt = t + rand(A.retarget[0], A.retarget[1]);
    }

    // wanderers also meander, so their paths curve instead of running straight between picks
    const aim = A.mode === "flow" ? e.target : e.target + (vnoise(t * 0.35 + e.seed, 0.5, e.seed) - 0.5) * 1.4 * (0.3 + settings.sway);
    let dx = Math.cos(aim);
    let dy = Math.sin(aim);
    const k = scaleFor(e);
    const reach = A.radius * k * R.cell;
    let boost = 1;
    let turnMul = 1;
    let crowd = 1.6;

    // koi: find the nearest pellet in range and go for it
    if (A.feeds && foods.length && !e.bokeh && !e.leaving) {
      const hx = e.x + Math.cos(e.heading) * 6.5 * k * R.cell;
      const hy = e.y + Math.sin(e.heading) * 6.5 * k * R.cell;
      // close koi rush in; koi further out notice more slowly and drift over
      const sense = reachPx * 2.6;
      let best = null;
      let bestD = sense;
      for (const f of foods) {
        if (f.eaten) continue;
        const d = Math.hypot(f.x - hx, f.y - hy);
        if (d < bestD) {
          bestD = d;
          best = f;
        }
      }
      if (best) {
        const close = clamp(1 - bestD / reachPx, 0, 1);
        const far = bestD > reachPx;
        const fx = (best.x - hx) / (bestD || 1);
        const fy = (best.y - hy) / (bestD || 1);
        const pull = far ? 2.2 : 3 + 5 * close;
        dx += fx * pull;
        dy += fy * pull;
        boost = far ? 3.2 : 3.6 + 3.0 * close;
        turnMul = far ? 2.2 : 2.6 + 3.5 * close;
        crowd = far ? 0.8 : 0.35;
        if (bestD < 3.5 * k * R.cell) boost *= 0.45;
        if (bestD < (1.3 * k + 0.8) * R.cell && best.age > 0.4 && t >= (e.nextBite || 0)) {
          best.eaten = true;
          e.nextBite = t + rand(0.5, 0.9);
          addRipple(best.x, best.y, { dur: 0.7, maxR: 2.5, chars: "°", color: [170, 200, 230] });
          e.retargetAt = t + rand(0.4, 1.4);
        }
      }
    }

    if (!e.bokeh) {
      for (const o of entities) {
        if (o === e || o.leaving || Math.abs(o.z - e.z) > 0.35) continue;
        const ox = e.x - o.x;
        const oy = e.y - o.y;
        const d = Math.hypot(ox, oy);
        const lim = (reach + o.A.radius * scaleFor(o) * R.cell) * 0.75;
        if (d > 0 && d < lim) {
          const w = (1 - d / lim) * crowd;
          dx += (ox / d) * w;
          dy += (oy / d) * w;
        }
      }
    }

    if (scare > 0 && !e.bokeh) {
      dx += e.scareX * 7 * scare;
      dy += e.scareY * 7 * scare;
      boost *= 1 + 2.2 * scare;
      turnMul *= 1 + 4 * scare;
    }

    if (A.hoverShy && pointer.active && !e.bokeh) {
      const px = e.x - pointer.x;
      const py = e.y - pointer.y;
      const d = Math.hypot(px, py);
      const lim = reach + 70 * R.dpr;
      if (d > 0 && d < lim) {
        const w = (1 - d / lim) * 2.5;
        dx += (px / d) * w;
        dy += (py / d) * w;
        boost *= 1 + (1 - d / lim) * 0.9;
        turnMul *= 1.8;
      }
    }

    // curious animals drift over to the cursor and circle it rather than piling onto it
    if (A.curious && pointer.active && !e.bokeh) {
      const px = pointer.x - e.x;
      const py = pointer.y - e.y;
      const d = Math.hypot(px, py);
      const lim = reachPx * 1.6;
      if (d > 0 && d < lim) {
        const w = (1 - d / lim) * 1.4;
        const pull = d < lim * 0.25 ? -0.6 : 1;
        const spin = e.baseOff < 0 ? -0.9 : 0.9;
        dx += ((px * pull - py * spin) / d) * w;
        dy += ((py * pull + px * spin) / d) * w;
      }
    }

    // steer the turn rate rather than the heading, so turns ease in and settle instead of snapping
    const desired = Math.atan2(dy, dx);
    const maxTurn = A.turn * turnMul * e.turnMod;
    const wantTurn = clamp(angleDiff(desired, e.heading) * 2.5, -maxTurn, maxTurn);
    e.turnRate += (wantTurn - e.turnRate) * (1 - Math.exp(-dt * (A.agility || 4) * Math.sqrt(turnMul)));
    e.heading += e.turnRate * dt;

    // speed eases too, so dashes and stops build up and die away
    const accel = (A.accel || 3) * (1 + 2 * scare);
    e.spd += (e.speedMod * boost - e.spd) * (1 - Math.exp(-dt * accel));

    // bendy bodies curve into the turn, the tail following the head's path
    if (A.bend) {
      const want = clamp(e.turnRate / A.turn, -1, 1) * A.bend;
      e.bend += (want - e.bend) * (1 - Math.exp(-dt * 5));
    }

    const parallax = e.bokeh ? 0.55 : 0.55 + 0.45 * e.z;
    const v = A.speed * e.speedMul * e.spd * sp * parallax * R.cell * k * 0.6;
    e.x += Math.cos(e.heading) * v * dt;
    e.y += Math.sin(e.heading) * v * dt;

    // wrap around, re-entering at a fresh spot along the far edge
    const m = reach + 4 * R.cell;
    if (e.x < -m) {
      e.x = R.W + m;
      e.y = rand(0, R.H);
    } else if (e.x > R.W + m) {
      e.x = -m;
      e.y = rand(0, R.H);
    }
    if (e.y < -m) {
      e.y = R.H + m;
      e.x = rand(0, R.W);
    } else if (e.y > R.H + m) {
      e.y = -m;
      e.x = rand(0, R.W);
    }
  }

  entities = entities.filter((e) => !(e.leaving && e.fade <= 0));
  bokehs = bokehs.filter((e) => !(e.leaving && e.fade <= 0));
}

/* ---------- drawing ---------- */

const glyphs = [];

function rasterize(e, order, buf, transparentBg) {
  const A = e.A;
  const k = scaleFor(e);
  const cx = e.x / R.cell + e.ox * k;
  const cy = e.y / R.cell + e.oy * k;
  const rad = A.radius * k;
  const i0 = Math.max(0, Math.floor(cx - rad));
  const i1 = Math.min(R.cols - 1, Math.ceil(cx + rad));
  const j0 = Math.max(0, Math.floor(cy - rad));
  const j1 = Math.min(R.rows - 1, Math.ceil(cy + rad));
  if (i0 > i1 || j0 > j1) return;

  const ang = e.heading + (A.facing || 0);
  const cs = Math.cos(ang) / k;
  const sn = Math.sin(ang) / k;
  const bend = A.bend ? e.bend : 0;
  const pivot = A.pivot || 0;
  const bright = e.bokeh ? 1 : lerp(0.38, 1, e.z);
  const fade = e.fade;
  const tick = (simTime * 5) | 0;
  const cols = R.cols;
  const occ = R.occ;

  for (let j = j0; j <= j1; j++) {
    const dy = j + 0.5 - cy;
    for (let i = i0; i <= i1; i++) {
      const dx = i + 0.5 - cx;
      const u = dx * cs + dy * sn;
      let v = -dx * sn + dy * cs;
      if (bend && u < pivot) v -= bend * sq(pivot - u);
      if (!A.sample(u, v, e)) continue;
      const idx = j * cols + i;
      const a = out.a * fade;
      if (a <= 0.01) continue;

      if (out.ch) {
        if (transparentBg) continue;
        const set = out.ch;
        const ch = set.length > 1 ? set[(hash2(i, j, e.seed + tick) * set.length) | 0] : set;
        glyphs.push(i, j, order, out.r * bright, out.g * bright, out.b * bright, a * (0.45 + 0.55 * bright), ch);
        continue;
      }

      const jit = 0.86 + 0.28 * hash2(i, j, e.seed);
      let r = out.r * jit;
      let g = out.g * jit;
      let b = out.b * jit;
      if (out.shine && hash2(i, j, e.seed ^ 77) < out.shine * 0.18) {
        r = lerp(r, 245, 0.65);
        g = lerp(g, 248, 0.65);
        b = lerp(b, 255, 0.65);
      }

      if (transparentBg) {
        const al = clamp(a * 255, 0, 255) | 0;
        buf[idx] = (al << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
        continue;
      }

      const p = buf[idx];
      const t = a * bright;
      const pr = p & 255;
      const pg = (p >>> 8) & 255;
      const pb = (p >>> 16) & 255;
      r = clamp(lerp(pr, r, t), 0, 255) | 0;
      g = clamp(lerp(pg, g, t), 0, 255) | 0;
      b = clamp(lerp(pb, b, t), 0, 255) | 0;
      buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
      if (a > 0.5) occ[idx] = order;
    }
  }
}

function emitTrails(e, dt) {
  if (!settings.trails || e.bokeh || e.fade < 0.5) return;
  const A = e.A;
  const tr = A.trail;
  const k = scaleFor(e);
  const ang = e.heading + (A.facing || 0);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  e.trailFlip = (e.trailFlip + 1) % tr.at.length;
  const [tu, tv0] = tr.at[e.trailFlip];
  // follow the body's bend, so the trail leaves from where the tail actually is
  const pivot = A.pivot || 0;
  const tv = A.bend && tu < pivot ? tv0 + e.bend * sq(pivot - tu) : tv0;
  const wx = e.x / R.cell + (e.ox + tu * c - tv * s) * k;
  const wy = e.y / R.cell + (e.oy + tu * s + tv * c) * k;
  const i = Math.floor(wx);
  const j = Math.floor(wy);
  if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) return;
  const idx = j * R.cols + i;
  if (idx === e.lastTrail) return;
  e.lastTrail = idx;
  if (Math.random() > 0.75) return;
  const bright = lerp(0.35, 0.9, e.z);
  R.tLife[idx] = bright;
  R.tChar[idx] = (Math.random() * tr.chars.length) | 0;
  R.tCol[idx * 3] = tr.color[0];
  R.tCol[idx * 3 + 1] = tr.color[1];
  R.tCol[idx * 3 + 2] = tr.color[2];
}

let trailChars = ".";

function render(dt) {
  const buf = R.buf;
  buf.fill(BG_PACKED);
  R.occ.fill(-1);
  glyphs.length = 0;

  const sorted = entities.slice().sort((a, b) => a.z - b.z);
  for (let n = 0; n < sorted.length; n++) {
    rasterize(sorted[n], n, buf, false);
    emitTrails(sorted[n], dt);
  }
  drawFood(buf);

  R.loCtx.putImageData(R.img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(R.lo, 0, 0, R.cols * R.cell, R.rows * R.cell);
  ctx.drawImage(R.overlay, 0, 0);

  ctx.font = R.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const half = R.cell / 2 + R.line / 2;

  // trails fade out underneath the animals
  const A = ANIMAL_BY_ID[current];
  trailChars = A.trail.chars;
  const life = R.tLife;
  const decay = dt / A.trail.life;
  const occ = R.occ;
  for (let idx = 0; idx < life.length; idx++) {
    const l = life[idx];
    if (l <= 0) continue;
    const nl = l - decay;
    life[idx] = nl;
    if (nl <= 0.02 || occ[idx] >= 0) continue;
    const i = idx % R.cols;
    const j = (idx / R.cols) | 0;
    ctx.fillStyle = `rgba(${R.tCol[idx * 3]},${R.tCol[idx * 3 + 1]},${R.tCol[idx * 3 + 2]},${(nl * 0.55).toFixed(3)})`;
    ctx.fillText(trailChars[R.tChar[idx] % trailChars.length], i * R.cell + half, j * R.cell + half);
  }

  for (let g = 0; g < glyphs.length; g += 8) {
    const i = glyphs[g];
    const j = glyphs[g + 1];
    const order = glyphs[g + 2];
    if (occ[j * R.cols + i] > order) continue;
    ctx.fillStyle = `rgba(${glyphs[g + 3] | 0},${glyphs[g + 4] | 0},${glyphs[g + 5] | 0},${glyphs[g + 6].toFixed(3)})`;
    ctx.fillText(glyphs[g + 7], i * R.cell + half, j * R.cell + half);
  }

  drawRipples(half);

  // out-of-focus foreground animals
  bctx.clearRect(0, 0, R.W, R.H);
  if (bokehs.length) {
    R.bbuf.fill(0);
    for (const b of bokehs) rasterize(b, 0, R.bbuf, true);
    R.bloCtx.putImageData(R.bimg, 0, 0);
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(R.blo, 0, 0, R.cols * R.cell, R.rows * R.cell);
  }
}

// pellets float on the surface, so they sit above the koi
const FOOD = [204, 126, 58];
function drawFood(buf) {
  const occ = R.occ;
  for (const f of foods) {
    const i = Math.floor(f.x / R.cell);
    const j = Math.floor(f.y / R.cell);
    if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
    const pop = clamp(f.age / 0.18, 0, 1);
    const a = pop * clamp((f.life - f.age) / 2.5, 0, 1);
    if (a <= 0.02) continue;
    const idx = j * R.cols + i;
    const p = buf[idx];
    const r = clamp(lerp(p & 255, FOOD[0] * f.tint, a), 0, 255) | 0;
    const g = clamp(lerp((p >>> 8) & 255, FOOD[1] * f.tint, a), 0, 255) | 0;
    const b = clamp(lerp((p >>> 16) & 255, FOOD[2] * f.tint, a), 0, 255) | 0;
    buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
    occ[idx] = 32000;
  }
}

function drawRipples(half) {
  for (const rp of ripples) {
    const p = clamp(rp.age / rp.dur, 0, 1);
    const radius = 0.6 + rp.maxR * (1 - Math.pow(1 - p, 2.2));
    const alpha = Math.pow(1 - p, 1.3) * 0.8;
    if (alpha <= 0.02) continue;
    const ci = rp.x / R.cell;
    const cj = rp.y / R.cell;
    const n = Math.max(8, Math.ceil(TAU * radius * 1.15));
    const seen = new Set();
    ctx.fillStyle = `rgba(${rp.color[0] | 0},${rp.color[1] | 0},${rp.color[2] | 0},${alpha.toFixed(3)})`;
    for (let q = 0; q < n; q++) {
      const a = (q / n) * TAU;
      const i = Math.floor(ci + Math.cos(a) * radius);
      const j = Math.floor(cj + Math.sin(a) * radius);
      const key = i * 65536 + j;
      if (seen.has(key) || i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
      seen.add(key);
      ctx.fillText(rp.chars[q % rp.chars.length], i * R.cell + half, j * R.cell + half);
    }
  }
}

let last = 0;
function frame(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016;
  last = now;
  step(dt);
  render(dt);
  requestAnimationFrame(frame);
}

/* =========================================================================
   UI: greeting, clock, search, shortcuts
   ========================================================================= */

const $ = (id) => document.getElementById(id);

function updateClock() {
  const now = new Date();
  const h = now.getHours();
  const name = settings.name.trim();
  let greet;
  if (h < 5 || h >= 22) greet = name ? `Still up, ${name}?` : "Still up?";
  else {
    const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    greet = name ? `${part}, ${name}` : part;
  }
  $("greeting").textContent = greet;

  const date = now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: !settings.clock24 });
  $("clock").textContent = `${date} · ${time}`.toUpperCase();
}

function looksLikeUrl(text) {
  if (/\s/.test(text)) return false;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return true;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(text)) return true;
  return /^[^\s/]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(text);
}

// a typed address as a full URL: a scheme is kept, local addresses get http, the rest https
function toUrl(text) {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return text;
  const local = /^(localhost|127\.|\d{1,3}(\.\d{1,3}){3})/i.test(text);
  return `${local ? "http" : "https"}://${text}`;
}

function runSearch(text) {
  if (looksLikeUrl(text)) {
    window.location.href = toUrl(text);
  } else if (typeof chrome !== "undefined" && chrome.search && chrome.search.query) {
    chrome.search.query({ text, disposition: "CURRENT_TAB" });
  } else {
    window.location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  }
}

/* ---------- search suggestions ---------- */

// Under the search bar: the shortcuts that match what's typed, then Google's completions of it
// (Settings > General). Completions are cached for the life of the tab.

const SUGGEST_URL = "https://suggestqueries.google.com/complete/search";
const MAX_SUGGESTIONS = 8;
const suggestCache = new Map(); // query -> [{ kind: "search" | "url", text, url? }]

async function webSuggestions(q, signal) {
  if (suggestCache.has(q)) return suggestCache.get(q);
  const u = new URL(SUGGEST_URL);
  u.search = new URLSearchParams({ client: "chrome", q, hl: navigator.language || "en" });
  const data = await (await fetch(u, { signal, credentials: "omit" })).json();
  const texts = Array.isArray(data[1]) ? data[1] : [];
  const types = (data[4] && data[4]["google:suggesttype"]) || [];
  const list = [];
  texts.forEach((text, i) => {
    if (typeof text !== "string") return;
    // a suggested site comes as an address; only http(s) ones are kept
    const url = types[i] === "NAVIGATION" && shortcutUrl(text);
    if (url) list.push({ kind: "url", text: text.replace(/^https?:\/\//, "").replace(/\/$/, ""), url });
    else list.push({ kind: "search", text });
  });
  if (suggestCache.size > 200) suggestCache.clear();
  suggestCache.set(q, list);
  return list;
}

// shortcuts whose name, a word of it, or address starts with what's typed
function linkSuggestions(q) {
  const lower = q.toLowerCase();
  const starts = (text) => text.toLowerCase().split(/\s+/).some((w) => w.startsWith(lower)) || text.toLowerCase().startsWith(lower);
  return settings.links
    .filter((link) => starts(shortTitle(link)) || linkHost(link.url).startsWith(lower))
    .slice(0, 3)
    .map((link) => ({ kind: "link", text: shortTitle(link), url: link.url }));
}

// one row of the list; for a search, what Google adds to the typed text is in bold
function suggestionRow(item, i, typed) {
  const row = document.createElement("div");
  row.className = "suggest-item";
  row.id = `sg${i}`;
  row.dataset.i = i;
  row.setAttribute("role", "option");
  row.setAttribute("aria-selected", "false");
  const label = document.createElement("span");
  label.className = "sg-text";
  if (item.kind === "search") {
    row.append(icon("magnifier", 16));
    if (typed && item.text.toLowerCase().startsWith(typed.toLowerCase())) {
      const rest = document.createElement("b");
      rest.textContent = item.text.slice(typed.length);
      label.append(item.text.slice(0, typed.length), rest);
    } else {
      label.textContent = item.text;
    }
    row.append(label);
    return row;
  }
  const src = faviconUrl(item.url);
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.width = img.height = 16;
    row.append(img);
  } else {
    row.append(icon("globe", 16));
  }
  label.textContent = item.text;
  row.append(label);
  if (item.kind === "link") {
    const hint = document.createElement("span");
    hint.className = "sg-hint";
    hint.textContent = linkHost(item.url);
    row.append(hint);
  }
  return row;
}

function setupComposer() {
  const form = $("composer");
  const input = $("query");
  const send = $("send");
  const box = $("suggest");
  let typed = ""; // what was typed, before the arrow keys put a suggestion in its place
  let items = [];
  let active = -1; // the highlighted row; -1 is the typed text
  let pending = null;
  let timer = 0;

  const close = () => {
    box.hidden = true;
    active = -1;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  };

  const show = (list) => {
    items = list.slice(0, MAX_SUGGESTIONS);
    const q = typed.trim();
    box.replaceChildren(...items.map((item, i) => suggestionRow(item, i, q)));
    active = -1;
    input.removeAttribute("aria-activedescendant");
    box.hidden = !items.length || document.activeElement !== input;
    input.setAttribute("aria-expanded", String(!box.hidden));
  };

  const update = () => {
    typed = input.value;
    send.disabled = typed.trim() === "";
    clearTimeout(timer);
    pending?.abort();
    const q = typed.trim();
    if (!q) return close();
    const links = settings.shortcuts ? linkSuggestions(q) : [];
    const seen = new Set(links.map((s) => s.url));
    const merge = (web) => show([...links, ...web.filter((s) => !seen.has(s.url))]);
    merge(settings.suggest ? suggestCache.get(q) || [] : []);
    if (!settings.suggest || suggestCache.has(q)) return;
    timer = setTimeout(() => {
      pending = new AbortController();
      webSuggestions(q, pending.signal)
        .then((web) => {
          if (input.value === typed) merge(web);
        })
        .catch(() => {}); // offline or blocked: the shortcuts alone
    }, 120);
  };

  const select = (i) => {
    active = i;
    for (const row of box.children) row.setAttribute("aria-selected", String(Number(row.dataset.i) === i));
    const item = items[i];
    input.value = !item ? typed : item.kind === "search" ? item.text : item.url;
    if (item) input.setAttribute("aria-activedescendant", `sg${i}`);
    else input.removeAttribute("aria-activedescendant");
  };

  const go = (item) => {
    close();
    if (item.kind === "search") runSearch(item.text);
    else window.location.href = item.url;
  };

  input.addEventListener("input", update);
  input.addEventListener("focus", () => {
    if (input.value.trim()) update();
  });
  input.addEventListener("blur", close);
  input.addEventListener("keydown", (ev) => {
    if (box.hidden || ev.isComposing) return;
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      const n = items.length + 1; // the rows and the typed text
      select(((active + 1 + (ev.key === "ArrowDown" ? 1 : n - 1)) % n) - 1);
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      input.value = typed;
      close();
    }
  });
  // pressing a row mustn't take the focus from the search box, or the list would close first
  box.addEventListener("pointerdown", (ev) => ev.preventDefault());
  box.addEventListener("click", (ev) => {
    const row = ev.target.closest(".suggest-item");
    if (row) go(items[Number(row.dataset.i)]);
  });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const item = !box.hidden && items[active];
    if (item) return go(item);
    const text = input.value.trim();
    if (text) runSearch(text);
  });
}

function faviconUrl(pageUrl) {
  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL) {
    const u = new URL(chrome.runtime.getURL("/_favicon/"));
    u.searchParams.set("pageUrl", pageUrl);
    u.searchParams.set("size", "64");
    return u.toString();
  }
  return "";
}

function linkHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function shortTitle(link) {
  return (link.title || "").trim() || linkHost(link.url);
}

// user-perceived characters, so an emoji built from several code points counts once
function graphemes(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
  return Array.from(text);
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const isLight = (hex) => {
  const [r, g, b] = hexRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 160;
};

// Heroicons v2, 24px outline (MIT, heroicons.com)
const ICONS = {
  plus: "M12 4.5v15m7.5-7.5h-15",
  magnifier: "m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z",
  globe:
    "M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418",
  xMark: "M6 18 18 6M6 6l12 12",
  pencil: "m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125",
  trash:
    "m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0",
  photo:
    "m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z",
  bars: "M3.75 9h16.5m-16.5 6.75h16.5",
  user: "M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z",
  sparkles:
    "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z",
  trend: "M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941",
  swatch:
    "M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z",
  squares:
    "M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z",
};

function icon(name, size, strokeWidth = 2) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  const attrs = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor" };
  Object.assign(attrs, { "stroke-width": strokeWidth, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  for (const k in attrs) svg.setAttribute(k, attrs[k]);
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

function textInput(placeholder, label) {
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = placeholder;
  input.spellcheck = false;
  if (label) input.setAttribute("aria-label", label);
  return input;
}

// a shortcut's address: http(s) only, so a typed javascript: or data: link never becomes one
function shortcutUrl(text) {
  if (!looksLikeUrl(text)) return "";
  try {
    const u = new URL(toUrl(text));
    return /^https?:$/.test(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

/* ---------- glass ---------- */

// The controls float on frosted glass: a blurred, tinted backdrop with a bright rim. Plain CSS
// backdrop-filter, so it stays cheap to draw over the moving scene.

// the look every glass surface shares; tiles take their tint and frost from the Shortcuts page
function applyGlass() {
  const root = document.documentElement.style;
  root.setProperty("--lg-rim", settings.glassRim);
  root.setProperty("--lg-frost", `${settings.glassFrost}px`);
  root.setProperty("--lg-tint", settings.glassTint);
  styleShortcuts();
}

/* ---------- notes ---------- */

// Paper notes lying on the scene, under the glass controls, wherever they're dragged. They're kept
// in chrome.storage.local, apart from the synced settings: sync's per-item limit is too small.

const NOTES_KEY = "asciiNewtab.notes";
const MAX_NOTES = 40;
const NOTE_COLORS = ["#fde68a", "#fecaca", "#bfdbfe", "#bbf7d0", "#e9d5ff", "#f3ecdc"];
let notes = []; // [{ id, text, x, y, w, h, color, tilt }], the last one on top
let notesSavedAt = 0;
let notesTimer = 0;
const noteEls = new Map(); // id -> element

function cleanNotes(list) {
  return (Array.isArray(list) ? list : [])
    .filter((n) => n && typeof n.id === "string")
    .map((n) => ({
      id: n.id,
      text: typeof n.text === "string" ? n.text : "",
      x: Number(n.x) || 0,
      y: Number(n.y) || 0,
      w: Number(n.w) || 220,
      h: Number(n.h) || 200,
      color: NOTE_COLORS.includes(n.color) ? n.color : NOTE_COLORS[0],
      tilt: Number(n.tilt) || 0,
    }))
    .slice(0, MAX_NOTES);
}

async function loadNotes() {
  try {
    const saved = hasChromeStorage ? (await chrome.storage.local.get(NOTES_KEY))[NOTES_KEY] : JSON.parse(localStorage.getItem(NOTES_KEY) || "null");
    notes = cleanNotes(saved?.notes);
    notesSavedAt = saved?.savedAt || 0;
  } catch {
    notes = [];
  }
}

// typing saves once it pauses; moves, resizes and deletes save straight away
function saveNotes(now = false) {
  clearTimeout(notesTimer);
  notesTimer = 0;
  if (!now) {
    notesTimer = setTimeout(() => saveNotes(true), 300);
    return;
  }
  notesSavedAt = Date.now();
  const value = { notes, savedAt: notesSavedAt };
  try {
    if (hasChromeStorage) chrome.storage.local.set({ [NOTES_KEY]: value });
    else localStorage.setItem(NOTES_KEY, JSON.stringify(value));
  } catch {
    /* storage is best effort */
  }
}

// a note's spot, kept inside the window so its top can always be grabbed again
function placeNote(el, note) {
  el.style.left = `${clamp(note.x, 0, Math.max(0, innerWidth - note.w))}px`;
  el.style.top = `${clamp(note.y, 0, Math.max(0, innerHeight - 40))}px`;
}

// the one touched last goes on top
function raiseNote(note) {
  if (notes[notes.length - 1] === note) return;
  notes.splice(notes.indexOf(note), 1);
  notes.push(note);
  notes.forEach((n, i) => noteEls.get(n.id)?.style.setProperty("z-index", i + 1));
  saveNotes();
}

const noteResize = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const note = notes.find((n) => n.id === target.dataset.id);
    const w = target.offsetWidth;
    const h = target.offsetHeight;
    if (!note || !w || (w === note.w && h === note.h)) continue;
    Object.assign(note, { w, h });
    saveNotes();
  }
});

function noteElement(note) {
  const el = document.createElement("div");
  el.className = "note";
  el.dataset.id = note.id;
  el.style.width = `${note.w}px`;
  el.style.height = `${note.h}px`;
  el.style.setProperty("--paper", note.color);
  el.style.setProperty("--tilt", `${note.tilt}deg`);
  placeNote(el, note);

  const bar = document.createElement("div");
  bar.className = "note-bar";
  bar.title = "Drag to move";
  const color = document.createElement("button");
  color.type = "button";
  color.className = "note-color";
  color.title = "Change colour";
  color.setAttribute("aria-label", "Change colour");
  const del = document.createElement("button");
  del.type = "button";
  del.className = "note-delete";
  del.title = "Delete note";
  del.setAttribute("aria-label", "Delete note");
  del.append(icon("xMark", 14));
  bar.append(color, del);

  const text = document.createElement("textarea");
  text.className = "note-text";
  text.value = note.text;
  text.placeholder = "Write something…";
  text.spellcheck = false;
  text.setAttribute("aria-label", "Note");
  el.append(bar, text);

  el.addEventListener("pointerdown", () => raiseNote(note), true);

  bar.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || ev.target.closest("button")) return;
    ev.preventDefault();
    bar.setPointerCapture(ev.pointerId);
    const ox = ev.clientX - el.offsetLeft;
    const oy = ev.clientY - el.offsetTop;
    el.classList.add("dragging");
    const move = (e) => {
      note.x = e.clientX - ox;
      note.y = e.clientY - oy;
      placeNote(el, note);
    };
    bar.addEventListener("pointermove", move);
    bar.addEventListener(
      "lostpointercapture",
      () => {
        bar.removeEventListener("pointermove", move);
        el.classList.remove("dragging");
        note.x = el.offsetLeft;
        note.y = el.offsetTop;
        saveNotes(true);
      },
      { once: true },
    );
  });

  color.addEventListener("click", () => {
    note.color = NOTE_COLORS[(NOTE_COLORS.indexOf(note.color) + 1) % NOTE_COLORS.length];
    el.style.setProperty("--paper", note.color);
    saveNotes(true);
  });

  // a note with writing on it takes a second click to delete
  let disarm = 0;
  del.addEventListener("click", () => {
    if (note.text.trim() && !del.classList.contains("armed")) {
      del.classList.add("armed");
      del.title = "Click again to delete";
      disarm = setTimeout(() => {
        del.classList.remove("armed");
        del.title = "Delete note";
      }, 2500);
      return;
    }
    clearTimeout(disarm);
    notes = notes.filter((n) => n !== note);
    renderNotes();
    saveNotes(true);
  });

  text.addEventListener("input", () => {
    note.text = text.value;
    saveNotes();
  });
  text.addEventListener("blur", () => {
    if (notesTimer) saveNotes(true);
  });
  text.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") text.blur();
  });
  return el;
}

function renderNotes() {
  const layer = $("notes");
  layer.hidden = !settings.notes;
  $("noteAdd").hidden = !settings.notes;
  // a note being written in keeps the caret when the notes are redrawn
  const was = document.activeElement?.classList.contains("note-text") ? document.activeElement : null;
  const keep = was && { id: was.closest(".note").dataset.id, start: was.selectionStart, end: was.selectionEnd };
  noteResize.disconnect();
  noteEls.clear();
  layer.replaceChildren(
    ...notes.map((note, i) => {
      const el = noteElement(note);
      el.style.zIndex = i + 1;
      noteEls.set(note.id, el);
      noteResize.observe(el);
      return el;
    }),
  );
  const again = keep && noteEls.get(keep.id)?.querySelector(".note-text");
  if (again) {
    again.focus();
    again.setSelectionRange(keep.start, keep.end);
  }
}

// a new note by the button, each a little up and left of the last so they don't stack exactly
function addNote() {
  if (!settings.notes || notes.length >= MAX_NOTES) return;
  const step = notes.length % 6;
  const note = {
    id: newId(),
    text: "",
    w: 220,
    h: 200,
    x: innerWidth - 220 - 90 - step * 26,
    y: innerHeight - 200 - 90 - step * 26,
    color: NOTE_COLORS[notes.length % NOTE_COLORS.length],
    tilt: Math.round((Math.random() * 4 - 2) * 10) / 10,
  };
  notes.push(note);
  renderNotes();
  noteEls.get(note.id)?.querySelector(".note-text").focus();
  saveNotes(true);
}

function setupNotes() {
  $("noteAdd").addEventListener("click", addNote);
  window.addEventListener("resize", () => {
    for (const note of notes) {
      const el = noteEls.get(note.id);
      if (el) placeNote(el, note);
    }
  });
  window.addEventListener("pagehide", () => {
    if (notesTimer) saveNotes(true);
  });
  renderNotes();
}

/* ---------- shortcut tiles ---------- */

const SHAPES = [
  { value: "circle", label: "Circle" },
  { value: "squircle", label: "Squircle" },
  { value: "rounded", label: "Rounded" },
  { value: "square", label: "Square" },
  { value: "hexagon", label: "Hexagon" },
  { value: "diamond", label: "Diamond" },
  { value: "leaf", label: "Leaf" },
  { value: "blob", label: "Blob" },
  { value: "none", label: "No tile" },
];

// shown in the settings preview until you add shortcuts of your own
const SAMPLE_LINKS = [
  { id: "sample1", title: "Mail", url: "https://mail.google.com/", icon: "text", glyph: "✉️", color: "" },
  { id: "sample2", title: "GitHub", url: "https://github.com/", icon: "auto", glyph: "", color: "" },
  { id: "sample3", title: "Music", url: "https://music.youtube.com/", icon: "text", glyph: "🎧", color: "" },
  { id: "sample4", title: "Docs", url: "https://docs.google.com/", icon: "auto", glyph: "", color: "" },
];

// the tile's picture: an uploaded image, the site's own icon, or an emoji / short text
function linkPlate(link) {
  const plate = document.createElement("span");
  plate.className = "sc-plate";
  if (link.color) plate.style.setProperty("--tile-color", link.color);
  const glyph = (text) => {
    const span = document.createElement("span");
    span.className = "sc-glyph";
    span.dataset.len = Math.min(graphemes(text).length, 3);
    span.textContent = text;
    return span;
  };
  const initial = () => glyph((graphemes(shortTitle(link))[0] || "?").toUpperCase());
  const src = link.icon === "image" ? media[`link:${link.id}`] : link.icon === "auto" ? faviconUrl(link.url) : "";
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.draggable = false;
    img.addEventListener("error", () => img.replaceWith(initial()), { once: true });
    plate.append(img);
  } else {
    plate.append(link.icon === "text" && link.glyph.trim() ? glyph(link.glyph.trim()) : initial());
  }
  return plate;
}

function shortcutTile(link, preview = false) {
  const a = document.createElement(preview ? "span" : "a");
  a.className = "shortcut";
  if (!preview) {
    a.href = link.url;
    a.title = link.title.trim() ? `${link.title.trim()} · ${linkHost(link.url)}` : link.url;
  }
  const label = document.createElement("span");
  label.className = "sc-label";
  label.textContent = shortTitle(link);
  a.append(linkPlate(link), label);
  return a;
}

function addTile(preview = false) {
  const add = document.createElement(preview ? "span" : "button");
  add.className = "shortcut add";
  const plate = document.createElement("span");
  plate.className = "sc-plate";
  plate.append(icon("plus", 18));
  const label = document.createElement("span");
  label.className = "sc-label";
  label.textContent = settings.links.length ? "Add" : "Add shortcut";
  add.append(plate, label);
  return add;
}

// the CSS variables and data attributes the tiles read, set on every element that holds tiles
function styleShortcuts() {
  const s = settings;
  const item = s.scLabel === "below" ? Math.max(s.scSize, s.scLabelWidth) : s.scLabel === "right" ? s.scSize + 10 + s.scLabelWidth : s.scSize;
  const vars = {
    "--sc-size": `${s.scSize}px`,
    "--sc-icon": `${Math.round(s.scSize * s.scIcon)}px`,
    "--sc-item": `${item}px`,
    "--sc-cols": s.scCols,
    "--sc-gap": `${s.scGap}px`,
    "--sc-x": `${s.scX}px`,
    "--sc-y": `${s.scY}px`,
    "--sc-bg": s.scBg,
    "--sc-alpha": `${Math.round(s.scBgAlpha * 100)}%`,
    "--sc-blur": `${s.scBlur}px`,
    "--sc-shadow": s.scShadow,
    "--sc-bw": `${s.scBorder}px`,
    "--sc-border": `color-mix(in srgb, ${s.scBorderColor} ${Math.round(s.scBorderAlpha * 100)}%, transparent)`,
    "--sc-opacity": s.scOpacity,
    "--sc-hover": s.scHover,
    "--sc-label-size": `${s.scLabelSize}px`,
    "--sc-label-w": `${s.scLabelWidth}px`,
    "--sc-label-color": s.scLabelColor,
  };
  for (const el of document.querySelectorAll(".sc-live")) {
    for (const k in vars) el.style.setProperty(k, vars[k]);
    Object.assign(el.dataset, { shape: s.scShape, label: s.scLabel, font: s.scFont, gray: s.scGray ? "1" : "0", labelBg: s.scLabelBg ? "1" : "0" });
  }
}

function renderShortcuts() {
  const box = $("links");
  box.hidden = !settings.shortcuts;
  box.dataset.pos = settings.scPos;
  if (box.hidden) closeLinkForm(false);
  const nav = $("shortcuts");
  nav.replaceChildren();
  for (const link of settings.links) {
    const item = document.createElement("div");
    item.className = "shortcut-item";
    item.dataset.id = link.id;
    item.append(shortcutTile(link));
    nav.append(item);
  }
  renderPreview();

  if (settings.links.length >= MAX_LINKS || !settings.scAddTile) return;
  const add = addTile();
  add.type = "button";
  add.id = "linkAdd";
  add.title = "Add shortcut";
  add.setAttribute("aria-label", "Add shortcut");
  add.setAttribute("aria-controls", "linkForm");
  add.setAttribute("aria-expanded", String(!$("linkForm").hidden));
  add.addEventListener("click", () => ($("linkForm").hidden ? openLinkForm() : closeLinkForm(false)));
  const item = document.createElement("div");
  item.className = "shortcut-item";
  item.append(add);
  nav.append(item);
}

// the tiles as they look right now, inside the settings dialog
function renderPreview() {
  const box = $("scPreview");
  if (!box) return;
  const nav = box.firstElementChild;
  nav.replaceChildren();
  const links = settings.links.length ? settings.links.slice(0, 8) : SAMPLE_LINKS;
  const tiles = links.map((link) => shortcutTile(link, true));
  if (settings.scAddTile && settings.links.length < MAX_LINKS) tiles.push(addTile(true));
  for (const tile of tiles) {
    const item = document.createElement("div");
    item.className = "shortcut-item";
    item.append(tile);
    nav.append(item);
  }
}

function addLink(url, title) {
  settings.links.push({ id: newId(), title, url, icon: "auto", glyph: "", color: "" });
  saveSettings();
  renderShortcuts();
  renderLinkList();
}

function removeLink(id) {
  settings.links = settings.links.filter((l) => l.id !== id);
  expanded.delete(id);
  if (media[`link:${id}`]) {
    delete media[`link:${id}`];
    saveMedia();
  }
  saveSettings();
  renderShortcuts();
  renderLinkList();
}

function openLinkForm() {
  const form = $("linkForm");
  form.reset();
  form.hidden = false;
  $("linkUrl").removeAttribute("aria-invalid");
  $("linkAdd")?.setAttribute("aria-expanded", "true");
  $("linkUrl").focus();
}

function closeLinkForm(focusBack) {
  const form = $("linkForm");
  if (form.hidden) return;
  form.hidden = true;
  const add = $("linkAdd");
  add?.setAttribute("aria-expanded", "false");
  if (focusBack) (add || $("shortcuts").querySelector(".shortcut-item:last-child .shortcut"))?.focus();
}

function setupLinks() {
  const form = $("linkForm");
  const url = $("linkUrl");
  url.addEventListener("input", () => url.removeAttribute("aria-invalid"));
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const href = shortcutUrl(url.value.trim());
    if (!href) {
      url.setAttribute("aria-invalid", "true");
      url.focus();
      return;
    }
    addLink(href, $("linkName").value.trim());
    closeLinkForm(true);
  });
  $("linkCancel").addEventListener("click", (ev) => closeLinkForm(ev.detail === 0));
  form.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    ev.stopPropagation();
    closeLinkForm(true);
  });
  document.addEventListener("pointerdown", (ev) => {
    if (!ev.target.closest("#linkForm, #linkAdd")) closeLinkForm(false);
  });
}

// right-click on a tile (or a long press, or the context-menu key) opens a small menu
// with Edit and Delete; Shift + right-click still gets the browser's own menu
function setupShortcutMenu() {
  const menu = document.createElement("div");
  menu.className = "sc-menu glass";
  menu.id = "scMenu";
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  document.body.append(menu);
  let opener = null;

  const close = (focusBack) => {
    if (menu.hidden) return;
    menu.hidden = true;
    if (focusBack) opener?.focus();
    opener = null;
  };

  const entry = (name, label, cls, run) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.tabIndex = -1;
    b.setAttribute("role", "menuitem");
    const text = document.createElement("span");
    text.textContent = label;
    b.append(icon(name, 15, 1.7), text);
    b.addEventListener("click", (ev) => {
      const id = menu.dataset.id;
      close(false);
      run(id, ev.detail === 0);
    });
    menu.append(b);
    return b;
  };
  const entries = [
    entry("pencil", "Edit", "", (id) => openSettings("shortcuts", id)),
    entry("trash", "Delete", "danger", (id, byKeyboard) => {
      removeLink(id);
      if (byKeyboard) $("linkAdd")?.focus();
    }),
  ];

  $("shortcuts").addEventListener("contextmenu", (ev) => {
    const item = ev.target.closest(".shortcut-item[data-id]");
    const link = item && settings.links.find((l) => l.id === item.dataset.id);
    if (!link || ev.shiftKey) return;
    ev.preventDefault();
    opener = item.querySelector(".shortcut");
    menu.dataset.id = link.id;
    menu.setAttribute("aria-label", shortTitle(link));
    menu.hidden = false;
    // at the pointer, or under the tile when the keyboard opened it; kept inside the window
    const r = opener.getBoundingClientRect();
    let x = ev.clientX;
    let y = ev.clientY;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) {
      x = r.left;
      y = r.bottom + 6;
    }
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    menu.style.left = `${clamp(x, 8, innerWidth - w - 8)}px`;
    menu.style.top = `${y + h > innerHeight - 8 ? Math.max(8, y - h) : y}px`;
    entries[0].focus();
  });

  menu.addEventListener("keydown", (ev) => {
    const i = entries.indexOf(document.activeElement);
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      const d = ev.key === "ArrowDown" ? 1 : -1;
      entries[(i + d + entries.length) % entries.length].focus();
    } else if (ev.key === "Escape" || ev.key === "Tab") {
      close(true);
    } else return;
    ev.preventDefault();
    ev.stopPropagation();
  });
  document.addEventListener("pointerdown", (ev) => {
    if (!menu.contains(ev.target)) close(false);
  });
  window.addEventListener("blur", () => close(false));
  let size = `${innerWidth}x${innerHeight}`;
  window.addEventListener("resize", () => {
    const now = `${innerWidth}x${innerHeight}`;
    if (now !== size) close(false);
    size = now;
  });
}

/* =========================================================================
   Portraits and the tab icon
   ========================================================================= */

// an animal drawn still: its sprite sampled onto a cells×cells grid of px-sized squares,
// cropped to its solid parts (wispy glyph parts become faint cells)
function portrait(A, cells, px) {
  const e = makeEntity(A, { x: 0, y: 0, z: 1, fade: 1 });
  e.pal = A.variants[0];
  e.phase = A.pose ?? 1.1;
  try {
    A.prep(e, 0.5, 4);
  } catch {
    /* the starting pose will do */
  }
  const ang = -Math.PI / 4 + (A.facing || 0);
  const cs = Math.cos(ang);
  const sn = Math.sin(ang);
  const at = (x, y) => A.sample(x * cs + y * sn, -x * sn + y * cs, e);

  const rad = A.radius * 1.6;
  const N = 96;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let j = 0; j < N; j++) {
    const y = ((j + 0.5) / N - 0.5) * 2 * rad;
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N - 0.5) * 2 * rad;
      if (!at(x, y) || out.ch || out.a < 0.15) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x0 > x1) {
    x0 = y0 = -rad;
    x1 = y1 = rad;
  }
  const span = Math.max(x1 - x0, y1 - y0) * 1.1;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;

  const c = document.createElement("canvas");
  c.width = c.height = cells * px;
  const g = c.getContext("2d");
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      if (!at(mx + ((i + 0.5) / cells - 0.5) * span, my + ((j + 0.5) / cells - 0.5) * span)) continue;
      // soft parts (halos, glyphs) fall off faster and fade out towards the edge,
      // so they read as a glow rather than a block
      const soft = out.ch || out.a < 0.95;
      const edge = clamp((1 - Math.hypot(i + 0.5 - cells / 2, j + 0.5 - cells / 2) / (cells / 2)) * 2.2, 0, 1);
      const a = soft ? (out.ch ? out.a * 0.45 : out.a * out.a) * edge : out.a;
      if (a < 0.05) continue;
      const jit = 0.86 + 0.28 * hash2(i, j, 7);
      g.fillStyle = `rgba(${clamp(out.r * jit, 0, 255) | 0},${clamp(out.g * jit, 0, 255) | 0},${clamp(out.b * jit, 0, 255) | 0},${a})`;
      g.fillRect(i * px, j * px, px, px);
    }
  }
  return c;
}

// the tab icon for one of the tabIcon choices, as an image URL ("" when there is none yet)
function tabIconUrl(kind = settings.tabIcon) {
  if (kind === "image") return media.tab || "";
  if (kind !== "animal" && kind !== "emoji") return "icons/icon32.png";
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const badge = (color) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(0, 0, 64, 64, 14);
    g.fill();
  };
  if (kind === "animal") {
    badge(`rgb(${BG.join(",")})`);
    g.drawImage(portrait(ANIMAL_BY_ID[current], 13, 4), 6, 6);
    return c.toDataURL("image/png");
  }
  const text = settings.tabEmoji.trim() || "?";
  if (settings.tabEmojiBg) badge(settings.tabEmojiColor);
  const n = graphemes(text).length;
  const room = settings.tabEmojiBg ? 50 : 62;
  let size = (settings.tabEmojiBg ? 40 : 54) * (n === 1 ? 1 : n === 2 ? 0.68 : 0.5);
  g.font = `600 ${size}px "Geist", system-ui, sans-serif`;
  let m = g.measureText(text);
  if (m.width > room) {
    size *= room / m.width;
    g.font = `600 ${size}px "Geist", system-ui, sans-serif`;
    m = g.measureText(text);
  }
  g.textAlign = "center";
  g.fillStyle = settings.tabEmojiBg && isLight(settings.tabEmojiColor) ? "#0b0d12" : "#ffffff";
  g.fillText(text, 32, 32 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return c.toDataURL("image/png");
}

function updateTab() {
  document.title = settings.tabTitle.trim() || "New Tab";
  $("favicon").href = tabIconUrl() || "icons/icon32.png";
}

/* =========================================================================
   UI: settings dialog
   ========================================================================= */

const TABS = [
  { id: "general", label: "General", icon: "user", about: "Your greeting and clock, search, notes, and how this page shows up in the tab strip." },
  { id: "animals", label: "Animals", icon: "sparkles", about: "Pick the scene, and how the animals react when you tap." },
  { id: "motion", label: "Motion", icon: "trend", about: "How many animals there are and how they move." },
  { id: "look", label: "Look", icon: "swatch", about: "Size, depth and texture of the scene, and the glass the controls are made of." },
  { id: "shortcuts", label: "Shortcuts", icon: "squares", about: "Your sites: what the tiles look like and where they sit on the page." },
];

// spots on the little screen in the Position picker, in % of its width and height
const POSITIONS = [
  { value: "top-left", label: "Top left", x: 10, y: 11, look: "c" },
  { value: "top", label: "Top", x: 50, y: 11, look: "h" },
  { value: "top-right", label: "Top right", x: 90, y: 11, look: "c" },
  { value: "left", label: "Left", x: 6, y: 50, look: "v" },
  { value: "above", label: "Above the search bar", x: 50, y: 39, look: "h" },
  { value: "below", label: "Below the search bar", x: 50, y: 63, look: "h" },
  { value: "right", label: "Right", x: 94, y: 50, look: "v" },
  { value: "bottom-left", label: "Bottom left", x: 10, y: 89, look: "c" },
  { value: "bottom", label: "Bottom", x: 50, y: 89, look: "h" },
  { value: "bottom-right", label: "Bottom right", x: 90, y: 89, look: "c" },
];

const TILE_SWATCHES = ["#10131b", "#ffffff", "#2563eb", "#0d9488", "#16a34a", "#f59e0b", "#e11d48", "#9333ea"];
const TEXT_SWATCHES = ["#e6eaf2", "#ffffff", "#9aa3b5", "#fde68a", "#93c5fd", "#0b0d12"];
const LINE_SWATCHES = ["#ffffff", "#000000", "#3287ff", "#f59e0b"];

const fmtPx = (v) => `${Math.round(v)}px`;
const fmtPct = (v) => `${Math.round(v * 100)}%`;
const fmt2 = (v) => v.toFixed(2);
const emojiTabIcon = () => settings.tabIcon === "emoji";
const hasTile = () => settings.scShape !== "none";
const labelShown = () => settings.scLabel !== "hidden";

// { tab } starts a page of the dialog, { section } a group on it, the rest are controls;
// `when` shows a control only while it applies
const CONTROLS = [
  { tab: "general" },
  { section: "Greeting" },
  { key: "name", label: "Your name", type: "text", placeholder: "Shown in the greeting" },
  { key: "clock24", label: "24-hour clock", type: "switch" },
  { section: "Search" },
  { key: "suggest", label: "Suggestions from Google", type: "switch" },
  { section: "Notes" },
  { key: "notes", label: "Show notes", type: "switch" },
  { section: "Browser tab" },
  {
    key: "tabIcon",
    label: "Tab icon",
    type: "choice",
    look: "cards",
    wide: true,
    options: [
      { value: "default", label: "Default" },
      { value: "animal", label: "Current animal" },
      { value: "emoji", label: "Emoji or text" },
      { value: "image", label: "Your image" },
    ],
  },
  { key: "tabEmoji", label: "Emoji or text", type: "text", max: 3, placeholder: "🦋", when: emojiTabIcon },
  { key: "tabEmojiBg", label: "Badge behind it", type: "switch", when: emojiTabIcon },
  { key: "tabEmojiColor", label: "Badge colour", type: "color", swatches: TILE_SWATCHES, when: () => emojiTabIcon() && settings.tabEmojiBg },
  { key: "tabImage", label: "Image", type: "upload", when: () => settings.tabIcon === "image" },
  { key: "tabTitle", label: "Tab title", type: "text", placeholder: "New Tab" },

  { tab: "animals" },
  { section: "Scene" },
  { key: "animal", label: "Animal", type: "animal", wide: true },
  { key: "random", label: "Random animal each new tab", type: "switch" },
  { section: "Interaction" },
  { key: "reach", label: "Tap reach", type: "range", min: 80, max: 480, step: 10, fmt: fmtPx },
  { key: "scare", label: "Startle strength", type: "range", min: 0, max: 2, step: 0.05, fmt: fmt2 },

  { tab: "motion" },
  { section: "Movement" },
  { key: "density", label: "Density", type: "range", min: 0.2, max: 2.5, step: 0.05, fmt: fmt2 },
  { key: "speed", label: "Speed", type: "range", min: 0.1, max: 3, step: 0.05, fmt: fmt2 },
  { key: "direction", label: "Direction", type: "range", min: 0, max: 359, step: 1, tune: true, fmt: (v) => `${v | 0}°` },
  { key: "spread", label: "Spread", type: "range", min: 0, max: 1, step: 0.01, tune: true, fmt: fmt2 },
  { key: "sway", label: "Sway", type: "range", min: 0, max: 1, step: 0.01, fmt: fmt2 },

  { tab: "look" },
  { section: "Animals" },
  { key: "size", label: "Size", type: "range", min: 0.5, max: 2.2, step: 0.05, fmt: fmt2 },
  { key: "depth", label: "Depth", type: "range", min: 0, max: 1, step: 0.01, fmt: fmt2 },
  { section: "Texture" },
  { key: "cell", label: "Cell size", type: "range", min: 6, max: 16, step: 1, fmt: fmtPx },
  { key: "trails", label: "ASCII trails", type: "switch" },
  { key: "bokeh", label: "Foreground blur", type: "switch" },
  { section: "Glass" },
  { key: "glassRim", label: "Rim light", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct },
  { key: "glassFrost", label: "Frost", type: "range", min: 0, max: 20, step: 0.5, fmt: (v) => `${v}px` },
  { key: "glassTint", label: "Tint", type: "range", min: 0, max: 0.9, step: 0.01, fmt: fmtPct },

  { tab: "shortcuts" },
  { section: "Preview" },
  { key: "scPreview", type: "preview", wide: true },
  { key: "shortcuts", label: "Show shortcuts", type: "switch" },
  { key: "scAddTile", label: "Show the + tile", type: "switch" },
  { section: "Your shortcuts" },
  { key: "links", type: "linklist", wide: true },
  { section: "Placement" },
  { key: "scPos", label: "Position", type: "position", wide: true },
  { key: "scX", label: "Nudge left / right", type: "range", min: -600, max: 600, step: 2, fmt: fmtPx },
  { key: "scY", label: "Nudge up / down", type: "range", min: -400, max: 400, step: 2, fmt: fmtPx },
  { key: "scCols", label: "Tiles per row", type: "range", min: 1, max: 12, step: 1, fmt: (v) => `${v | 0}` },
  { key: "scGap", label: "Spacing", type: "range", min: 0, max: 48, step: 1, fmt: fmtPx },
  { section: "Tile" },
  { key: "scShape", label: "Shape", type: "choice", look: "shapes", wide: true, options: SHAPES },
  { key: "scSize", label: "Tile size", type: "range", min: 28, max: 96, step: 1, fmt: fmtPx },
  { key: "scIcon", label: "Icon size", type: "range", min: 0.25, max: 0.95, step: 0.01, fmt: fmtPct },
  { key: "scBg", label: "Tile colour", type: "color", swatches: TILE_SWATCHES, when: hasTile },
  { key: "scBgAlpha", label: "Tile tint", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct, when: hasTile },
  { key: "scBlur", label: "Frost", type: "range", min: 0, max: 30, step: 1, fmt: fmtPx, when: hasTile },
  { key: "scShadow", label: "Shadow", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct, when: hasTile },
  { key: "scBorder", label: "Border width", type: "range", min: 0, max: 4, step: 0.5, fmt: (v) => `${v}px`, when: hasTile },
  { key: "scBorderAlpha", label: "Border opacity", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct, when: hasTile },
  { key: "scBorderColor", label: "Border colour", type: "color", swatches: LINE_SWATCHES, when: hasTile },
  { key: "scOpacity", label: "Opacity until hovered", type: "range", min: 0.1, max: 1, step: 0.01, fmt: fmtPct },
  { key: "scGray", label: "Grey icons until hovered", type: "switch" },
  { key: "scHover", label: "Grow on hover", type: "range", min: 1, max: 1.3, step: 0.01, fmt: (v) => (v > 1 ? `+${Math.round((v - 1) * 100)}%` : "Off") },
  { section: "Label" },
  {
    key: "scLabel",
    label: "Label",
    type: "choice",
    options: [
      { value: "below", label: "Below" },
      { value: "right", label: "Beside" },
      { value: "hidden", label: "Hidden" },
    ],
  },
  {
    key: "scFont",
    label: "Font",
    type: "choice",
    options: [
      { value: "sans", label: "Sans" },
      { value: "mono", label: "Mono" },
    ],
    when: labelShown,
  },
  { key: "scLabelSize", label: "Text size", type: "range", min: 9, max: 18, step: 0.5, fmt: (v) => `${v}px`, when: labelShown },
  { key: "scLabelWidth", label: "Max width", type: "range", min: 40, max: 200, step: 2, fmt: fmtPx, when: labelShown },
  { key: "scLabelColor", label: "Text colour", type: "color", swatches: TEXT_SWATCHES, when: labelShown },
  { key: "scLabelBg", label: "Backing behind the text", type: "switch", when: labelShown },
];

// kept by Reset: who you are, which animal, and your shortcuts
const NO_RESET = new Set(["name", "animal", "random", "links"]);

const controls = []; // { c, row, paint }
let activeTab = TABS[0].id;

function getValue(c) {
  return c.tune ? settings.tune[current][c.key] : settings[c.key];
}

function setValue(c, v) {
  if (c.tune) settings.tune[current][c.key] = v;
  else settings[c.key] = v;
  saveSettings();
  onSettingChanged(c.key);
}

function onSettingChanged(key) {
  if (key === "density" || key === "bokeh") syncPopulation();
  if (key === "cell") resize();
  if (key === "name" || key === "clock24") updateClock();
  if (key === "notes") renderNotes();
  if (key === "shortcuts" || key === "scPos" || key === "scAddTile") renderShortcuts();
  if (/^sc[A-Z]/.test(key)) styleShortcuts();
  if (/^glass[A-Z]/.test(key)) applyGlass();
  if (/^tab[A-Z]/.test(key)) {
    updateTab();
    paintControl("tabIcon");
  }
  refreshRows();
}

function refreshRows() {
  for (const { c, row } of controls) if (c.when) row.hidden = !c.when();
}

function paintControl(key) {
  controls.find((x) => x.c.key === key)?.paint();
}

function syncTweaks() {
  refreshRows();
  for (const { paint } of controls) paint();
}

// buttons that behave as one radio group: arrow keys move and pick, only the picked one is tabbable
function radioGroup(group, buttons, values, get, set) {
  group.setAttribute("role", "radiogroup");
  const paint = () => {
    const v = get();
    const k = Math.max(0, values.indexOf(v));
    buttons.forEach((b, i) => {
      b.setAttribute("aria-checked", String(values[i] === v));
      b.tabIndex = i === k ? 0 : -1;
    });
  };
  buttons.forEach((b, i) => {
    b.type = "button";
    b.setAttribute("role", "radio");
    b.addEventListener("click", () => {
      set(values[i]);
      paint();
    });
    b.addEventListener("keydown", (ev) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (!d) return;
      ev.preventDefault();
      const n = (i + d + buttons.length) % buttons.length;
      set(values[n]);
      paint();
      buttons[n].focus();
    });
  });
  return paint;
}

function colorField(id, get, set, swatches = []) {
  const wrap = document.createElement("div");
  wrap.className = "color-field";
  const chips = swatches.map((hex) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.style.setProperty("--c", hex);
    b.title = hex;
    b.setAttribute("aria-label", `Colour ${hex}`);
    b.addEventListener("click", () => {
      set(hex);
      paint();
    });
    wrap.append(b);
    return b;
  });
  const input = document.createElement("input");
  input.type = "color";
  if (id) input.id = id;
  input.title = "Any colour";
  input.addEventListener("input", () => {
    set(input.value);
    paint();
  });
  wrap.append(input);
  const paint = () => {
    const v = (get() || "#000000").toLowerCase();
    input.value = v;
    chips.forEach((b, i) => b.setAttribute("aria-pressed", String(swatches[i] === v)));
  };
  return { el: wrap, paint };
}

function choiceField(c, labelId) {
  const group = document.createElement("div");
  group.className = `seg ${c.look || ""}`;
  group.setAttribute("aria-labelledby", labelId);
  const values = c.options.map((o) => o.value);
  const thumbs = [];
  const buttons = c.options.map((o) => {
    const b = document.createElement("button");
    b.className = "seg-opt";
    if (c.look === "shapes") {
      // each swatch is its own little tile scope, so it shows its shape rather than the chosen one
      const demo = document.createElement("span");
      demo.className = "shape-demo sc-scope";
      demo.dataset.shape = o.value;
      const plate = document.createElement("span");
      plate.className = "sc-plate";
      demo.append(plate);
      b.append(demo);
    } else if (c.look === "cards") {
      const thumb = document.createElement("span");
      thumb.className = "seg-thumb";
      thumbs.push(thumb);
      b.append(thumb);
    }
    const text = document.createElement("span");
    text.textContent = o.label;
    b.append(text);
    group.append(b);
    return b;
  });
  const paintRadios = radioGroup(group, buttons, values, () => getValue(c), (v) => setValue(c, v));
  const paint = () => {
    paintRadios();
    thumbs.forEach((thumb, i) => {
      const src = tabIconUrl(values[i]);
      if (!src) return thumb.replaceChildren(icon("photo", 20, 1.5));
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      thumb.replaceChildren(img);
    });
  };
  return { el: group, paint };
}

function positionField(c, labelId) {
  const wrap = document.createElement("div");
  wrap.className = "pos-field";
  const screen = document.createElement("div");
  screen.className = "pos-screen";
  screen.setAttribute("aria-labelledby", labelId);
  const greet = document.createElement("span");
  greet.className = "pos-greet";
  const bar = document.createElement("span");
  bar.className = "pos-bar";
  screen.append(greet, bar);
  const buttons = POSITIONS.map((P) => {
    const b = document.createElement("button");
    b.className = `pos-spot ${P.look}`;
    b.style.left = `${P.x}%`;
    b.style.top = `${P.y}%`;
    b.title = P.label;
    b.setAttribute("aria-label", P.label);
    screen.append(b);
    return b;
  });
  const caption = document.createElement("p");
  caption.className = "pos-caption";
  wrap.append(screen, caption);
  const values = POSITIONS.map((P) => P.value);
  // a new spot starts without the old nudge, which was measured from somewhere else
  const set = (v) => {
    settings.scX = settings.scY = 0;
    setValue(c, v);
    paintControl("scX");
    paintControl("scY");
  };
  const paintRadios = radioGroup(screen, buttons, values, () => getValue(c), set);
  const paint = () => {
    paintRadios();
    const P = POSITIONS.find((p) => p.value === getValue(c));
    caption.textContent = `${P ? P.label : ""}. Fine-tune it with the nudge sliders.`;
  };
  return { el: wrap, paint };
}

function animalField(labelId) {
  const grid = document.createElement("div");
  grid.className = "animal-grid";
  grid.setAttribute("aria-labelledby", labelId);
  const buttons = ANIMALS.map((A, n) => {
    const b = document.createElement("button");
    b.className = "animal-card";
    b.style.setProperty("--swatch", `rgb(${A.swatch.join(",")})`);
    const pic = portrait(A, 18, 4);
    pic.className = "animal-pic";
    pic.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.textContent = A.label;
    const key = document.createElement("kbd");
    key.textContent = (n + 1) % 10;
    b.append(pic, name, key);
    grid.append(b);
    return b;
  });
  const set = (id) => {
    switchAnimal(id);
    syncTweaks(); // direction and spread are kept per animal
  };
  return { el: grid, paint: radioGroup(grid, buttons, ANIMALS.map((A) => A.id), () => current, set) };
}

function tabImageField() {
  const wrap = document.createElement("div");
  wrap.className = "upload-field";
  const thumb = document.createElement("span");
  thumb.className = "upload-thumb";
  const pick = document.createElement("button");
  pick.type = "button";
  pick.className = "pill";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "pill";
  clear.textContent = "Remove";
  wrap.append(thumb, pick, clear);
  const changed = () => {
    saveMedia();
    updateTab();
    paint();
    paintControl("tabIcon");
  };
  pick.addEventListener("click", () =>
    pickImage((url) => {
      media.tab = url;
      changed();
    }),
  );
  clear.addEventListener("click", () => {
    delete media.tab;
    changed();
  });
  const paint = () => {
    if (media.tab) {
      const img = document.createElement("img");
      img.src = media.tab;
      img.alt = "";
      thumb.replaceChildren(img);
    } else thumb.replaceChildren(icon("photo", 18, 1.5));
    pick.textContent = media.tab ? "Replace image" : "Upload image";
    clear.hidden = !media.tab;
  };
  return { el: wrap, paint };
}

function buildControl(c) {
  const row = document.createElement("div");
  row.className = `control ${c.type}` + (c.wide ? " wide" : "");
  const id = `tw-${c.key}`;
  // inputs get a <label for>, radio groups and the like are named through aria-labelledby
  const addLabel = (forInput) => {
    const el = document.createElement(forInput ? "label" : "span");
    el.className = "control-label";
    el.textContent = c.label;
    if (forInput) el.htmlFor = id;
    else el.id = `${id}-label`;
    row.append(el);
  };
  let paint = () => {};
  let field = null;

  if (c.type === "range") {
    addLabel(true);
    const o = document.createElement("output");
    o.htmlFor = id;
    const input = document.createElement("input");
    Object.assign(input, { type: "range", id, min: c.min, max: c.max, step: c.step });
    input.addEventListener("input", () => {
      setValue(c, parseFloat(input.value));
      paint();
    });
    row.append(o, input);
    paint = () => {
      const v = getValue(c);
      input.value = v;
      o.textContent = c.fmt(v);
      input.style.setProperty("--p", `${((v - c.min) / (c.max - c.min)) * 100}%`);
    };
  } else if (c.type === "switch") {
    addLabel(true);
    const b = document.createElement("button");
    b.type = "button";
    b.id = id;
    b.className = "toggle";
    b.setAttribute("role", "switch");
    b.addEventListener("click", () => {
      setValue(c, !getValue(c));
      paint();
    });
    row.append(b);
    paint = () => b.setAttribute("aria-checked", String(!!getValue(c)));
  } else if (c.type === "text") {
    addLabel(true);
    const input = textInput(c.placeholder || "");
    input.id = id;
    input.maxLength = 40;
    input.addEventListener("input", () => {
      const g = graphemes(input.value);
      if (c.max && g.length > c.max) input.value = g.slice(0, c.max).join("");
      setValue(c, input.value);
    });
    row.append(input);
    paint = () => {
      if (document.activeElement !== input) input.value = getValue(c);
    };
  } else if (c.type === "color") {
    addLabel(true);
    field = colorField(id, () => getValue(c), (v) => setValue(c, v), c.swatches);
  } else if (c.type === "choice") {
    addLabel(false);
    field = choiceField(c, `${id}-label`);
  } else if (c.type === "position") {
    addLabel(false);
    field = positionField(c, `${id}-label`);
  } else if (c.type === "animal") {
    addLabel(false);
    field = animalField(`${id}-label`);
  } else if (c.type === "upload") {
    addLabel(false);
    field = tabImageField();
  } else if (c.type === "linklist") {
    buildLinkEditor(row);
  } else if (c.type === "preview") {
    const box = document.createElement("div");
    box.className = "sc-preview sc-scope sc-live";
    box.id = "scPreview";
    box.setAttribute("aria-hidden", "true");
    const nav = document.createElement("div");
    nav.className = "shortcuts";
    box.append(nav);
    row.append(box);
  }

  if (field) {
    row.append(field.el);
    paint = field.paint;
  }
  controls.push({ c, row, paint });
  return row;
}

/* ---------- the shortcut list editor ---------- */

let renderLinkList = () => {};
const expanded = new Set(); // ids of shortcuts whose icon options are open

function buildLinkEditor(row) {
  const list = document.createElement("ul");
  list.className = "link-list sc-scope sc-live";
  list.id = "linkList";
  list.setAttribute("aria-label", "Your shortcuts");
  const empty = document.createElement("p");
  empty.className = "link-empty";
  empty.textContent = "No shortcuts yet. Add your first one below.";

  const form = document.createElement("form");
  form.className = "link-new";
  form.autocomplete = "off";
  const url = textInput("Address, e.g. github.com", "Address");
  const name = textInput("Name (optional)", "Name");
  name.maxLength = 40;
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "pill primary";
  submit.textContent = "Add shortcut";
  form.append(url, name, submit);
  url.addEventListener("input", () => url.removeAttribute("aria-invalid"));
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const href = shortcutUrl(url.value.trim());
    if (!href) {
      url.setAttribute("aria-invalid", "true");
      url.focus();
      return;
    }
    addLink(href, name.value.trim());
    form.reset();
    url.focus();
  });
  row.append(list, empty, form);

  // drag a row by its grip; the list reorders live and is saved on drop
  let dragId = null;
  list.addEventListener("dragover", (ev) => {
    if (!dragId) return;
    ev.preventDefault();
    const dragging = list.querySelector(".dragging");
    const next = [...list.querySelectorAll(".link-row:not(.dragging)")].find((el) => {
      const r = el.getBoundingClientRect();
      return ev.clientY < r.top + r.height / 2;
    });
    if (next) list.insertBefore(dragging, next);
    else list.append(dragging);
  });
  list.addEventListener("drop", (ev) => ev.preventDefault());

  const commitOrder = () => {
    const order = [...list.children].map((li) => li.dataset.id);
    settings.links.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    saveSettings();
    renderShortcuts();
  };

  const move = (id, d) => {
    const i = settings.links.findIndex((l) => l.id === id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= settings.links.length) return;
    [settings.links[i], settings.links[j]] = [settings.links[j], settings.links[i]];
    saveSettings();
    renderShortcuts();
    renderLinkList();
    list.querySelector(`[data-id="${CSS.escape(id)}"] .grip`)?.focus();
  };

  function linkRow(link) {
    const li = document.createElement("li");
    li.className = "link-row";
    li.dataset.id = link.id;
    const name = shortTitle(link);
    const changed = () => {
      saveSettings();
      renderShortcuts();
      face.replaceChildren(linkPlate(link));
    };

    const grip = document.createElement("button");
    grip.type = "button";
    grip.className = "grip";
    grip.title = "Drag to reorder, or use the arrow keys";
    grip.setAttribute("aria-label", `Move ${name}`);
    grip.append(icon("bars", 16, 1.8));
    grip.addEventListener("pointerdown", () => (li.draggable = true));
    grip.addEventListener("pointerup", () => (li.draggable = false));
    grip.addEventListener("keydown", (ev) => {
      const d = ev.key === "ArrowUp" ? -1 : ev.key === "ArrowDown" ? 1 : 0;
      if (!d) return;
      ev.preventDefault();
      move(link.id, d);
    });
    li.addEventListener("dragstart", (ev) => {
      dragId = link.id;
      li.classList.add("dragging");
      ev.dataTransfer.effectAllowed = "move";
      ev.dataTransfer.setData("text/plain", link.url);
    });
    li.addEventListener("dragend", () => {
      li.draggable = false;
      li.classList.remove("dragging");
      dragId = null;
      commitOrder();
    });

    const face = document.createElement("button");
    face.type = "button";
    face.className = "link-face";
    face.title = "Icon and colour";
    face.setAttribute("aria-label", `Icon and colour for ${name}`);
    face.setAttribute("aria-expanded", String(expanded.has(link.id)));
    face.setAttribute("aria-controls", `more-${link.id}`);
    face.append(linkPlate(link));

    const title = textInput(linkHost(link.url), "Name");
    title.className = "link-title";
    title.maxLength = 40;
    title.value = link.title;
    title.addEventListener("input", () => {
      link.title = title.value;
      changed();
    });

    const address = textInput("Address", "Address");
    address.className = "link-url";
    address.value = link.url;
    address.addEventListener("input", () => address.removeAttribute("aria-invalid"));
    address.addEventListener("change", () => {
      const href = shortcutUrl(address.value.trim());
      if (!href) {
        address.setAttribute("aria-invalid", "true");
        return;
      }
      link.url = address.value = href;
      title.placeholder = linkHost(href);
      changed();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "pill icon danger";
    del.title = "Remove";
    del.setAttribute("aria-label", `Remove ${name}`);
    del.append(icon("trash", 14, 1.7));
    del.addEventListener("click", (ev) => {
      removeLink(link.id);
      if (ev.detail === 0) url.focus();
    });

    const main = document.createElement("div");
    main.className = "link-main";
    main.append(grip, face, title, address, del);

    // icon and colour options, folded away under the tile preview
    const more = document.createElement("div");
    more.className = "link-more";
    more.id = `more-${link.id}`;
    more.hidden = !expanded.has(link.id);
    face.addEventListener("click", () => {
      const open = more.hidden;
      more.hidden = !open;
      face.setAttribute("aria-expanded", String(open));
      if (open) expanded.add(link.id);
      else expanded.delete(link.id);
    });

    const kindLabel = document.createElement("span");
    kindLabel.className = "control-label";
    kindLabel.id = `kind-${link.id}`;
    kindLabel.textContent = "Icon";
    const kinds = document.createElement("div");
    kinds.className = "seg";
    kinds.setAttribute("aria-labelledby", kindLabel.id);
    const KINDS = [
      { value: "auto", label: "Site icon" },
      { value: "text", label: "Emoji or text" },
      { value: "image", label: "Image" },
    ];
    const kindButtons = KINDS.map((k) => {
      const b = document.createElement("button");
      b.className = "seg-opt";
      b.textContent = k.label;
      kinds.append(b);
      return b;
    });

    const glyph = textInput("🔥 or AB", "Emoji or text");
    glyph.className = "link-glyph";
    glyph.value = link.glyph;
    glyph.addEventListener("input", () => {
      const g = graphemes(glyph.value);
      if (g.length > 3) glyph.value = g.slice(0, 3).join("");
      link.glyph = glyph.value;
      changed();
    });

    const upload = document.createElement("button");
    upload.type = "button";
    upload.className = "pill";
    const pick = () =>
      pickImage((data) => {
        media[`link:${link.id}`] = data;
        saveMedia();
        changed();
        syncMore();
      });
    upload.addEventListener("click", pick);

    radioGroup(kinds, kindButtons, KINDS.map((k) => k.value), () => link.icon, (v) => {
      link.icon = v;
      changed();
      syncMore();
      if (v === "image" && !media[`link:${link.id}`]) pick();
    })();

    const colorLabel = document.createElement("span");
    colorLabel.className = "control-label";
    colorLabel.textContent = "Tile colour";
    const color = colorField("", () => link.color || settings.scBg, (v) => {
      link.color = v;
      changed();
      syncMore();
    }, TILE_SWATCHES);
    color.el.setAttribute("aria-label", `Tile colour for ${name}`);
    const clearColor = document.createElement("button");
    clearColor.type = "button";
    clearColor.className = "pill";
    clearColor.textContent = "Use default";
    clearColor.addEventListener("click", () => {
      link.color = "";
      changed();
      syncMore();
    });

    const line1 = document.createElement("div");
    line1.className = "link-more-line";
    line1.append(kindLabel, kinds, glyph, upload);
    const line2 = document.createElement("div");
    line2.className = "link-more-line";
    line2.append(colorLabel, color.el, clearColor);
    more.append(line1, line2);

    function syncMore() {
      glyph.hidden = link.icon !== "text";
      upload.hidden = link.icon !== "image";
      upload.textContent = media[`link:${link.id}`] ? "Replace image" : "Upload image";
      clearColor.hidden = !link.color;
      color.paint();
    }
    syncMore();

    li.append(main, more);
    return li;
  }

  renderLinkList = () => {
    list.replaceChildren(...settings.links.map(linkRow));
    empty.hidden = settings.links.length > 0;
    const full = settings.links.length >= MAX_LINKS;
    url.disabled = name.disabled = submit.disabled = full;
    url.placeholder = full ? `That's the most there can be (${MAX_LINKS})` : "Address, e.g. github.com";
  };
  renderLinkList();
}

/* ---------- the dialog itself ---------- */

function buildTweaks() {
  const nav = $("tweaksNav");
  const body = $("tweaksBody");
  let panel = null;
  let grid = null;
  for (const c of CONTROLS) {
    if (c.tab) {
      const T = TABS.find((t) => t.id === c.tab);
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "tab";
      tab.id = `tab-${T.id}`;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", `panel-${T.id}`);
      const label = document.createElement("span");
      label.textContent = T.label;
      tab.append(icon(T.icon, 18, 1.6), label);
      tab.addEventListener("click", () => selectTab(T.id));
      nav.append(tab);

      panel = document.createElement("section");
      panel.className = "tab-panel";
      panel.id = `panel-${T.id}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      const h = document.createElement("h2");
      h.textContent = T.label;
      const about = document.createElement("p");
      about.className = "about";
      about.textContent = T.about;
      panel.append(h, about);
      body.append(panel);
      continue;
    }
    if (c.section) {
      const group = document.createElement("section");
      group.className = "group";
      const h = document.createElement("h3");
      h.textContent = c.section;
      grid = document.createElement("div");
      grid.className = "group-grid";
      group.append(h, grid);
      panel.append(group);
      continue;
    }
    grid.append(buildControl(c));
  }

  nav.addEventListener("keydown", (ev) => {
    const tabs = [...nav.querySelectorAll(".tab")];
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    const n = d ? (i + d + tabs.length) % tabs.length : ev.key === "Home" ? 0 : ev.key === "End" ? tabs.length - 1 : -1;
    if (n < 0) return;
    ev.preventDefault();
    selectTab(TABS[n].id);
    tabs[n].focus();
  });

  const dialog = $("tweaks");
  const toggle = $("tweaksToggle");
  toggle.addEventListener("click", () => (dialog.open ? closeSettings() : openSettings()));
  $("tweaksClose").addEventListener("click", closeSettings);
  $("tweaksReset").addEventListener("click", () => resetTab(activeTab));
  dialog.addEventListener("cancel", (ev) => {
    ev.preventDefault();
    closeSettings();
  });
  dialog.addEventListener("close", () => toggle.setAttribute("aria-expanded", "false"));
  // a click on the dimmed page around the dialog closes it
  let downOutside = false;
  dialog.addEventListener("pointerdown", (ev) => (downOutside = ev.target === dialog));
  dialog.addEventListener("click", (ev) => {
    if (ev.target === dialog && downOutside) closeSettings();
  });

  // hold to fade the dialog out and see the page behind it
  const peek = $("tweaksPeek");
  const setPeek = (on) => dialog.classList.toggle("peek", on);
  peek.addEventListener("pointerdown", (ev) => {
    peek.setPointerCapture(ev.pointerId);
    setPeek(true);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) peek.addEventListener(type, () => setPeek(false));
  peek.addEventListener("keydown", (ev) => {
    if (ev.key !== " " && ev.key !== "Enter") return;
    ev.preventDefault();
    setPeek(true);
  });
  peek.addEventListener("keyup", (ev) => {
    if (ev.key === " " || ev.key === "Enter") setPeek(false);
  });

  selectTab(activeTab);
}

function selectTab(id) {
  activeTab = id;
  for (const T of TABS) {
    const on = T.id === id;
    const tab = $(`tab-${T.id}`);
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on ? 0 : -1;
    tab.autofocus = on;
    $(`panel-${T.id}`).hidden = !on;
  }
  const reset = $("tweaksReset");
  reset.textContent = "Reset";
  reset.title = `Put the ${TABS.find((T) => T.id === id).label} settings back to their defaults`;
  $("tweaksBody").scrollTop = 0;
}

function openSettings(tab, linkId) {
  const dialog = $("tweaks");
  if (tab) selectTab(tab);
  if (!dialog.open) {
    syncTweaks();
    dialog.showModal();
    $("tweaksToggle").setAttribute("aria-expanded", "true");
  }
  if (linkId) {
    expanded.add(linkId);
    renderLinkList();
    const row = $("linkList").querySelector(`[data-id="${CSS.escape(linkId)}"]`);
    row?.scrollIntoView({ block: "center" });
    row?.querySelector(".link-title")?.focus();
  }
}

function closeSettings() {
  const dialog = $("tweaks");
  if (!dialog.open || dialog.classList.contains("closing")) return;
  dialog.classList.add("closing");
  setTimeout(
    () => {
      dialog.classList.remove("closing", "peek");
      dialog.close();
    },
    reducedMotion.matches ? 0 : 140,
  );
}

function resetTab(id) {
  const fresh = defaultTune()[current];
  let inTab = false;
  for (const c of CONTROLS) {
    if (c.tab) {
      inTab = c.tab === id;
      continue;
    }
    if (!inTab || !c.key || NO_RESET.has(c.key)) continue;
    if (c.tune) settings.tune[current][c.key] = fresh[c.key];
    else if (c.key in DEFAULTS) settings[c.key] = structuredClone(DEFAULTS[c.key]);
  }
  saveSettings();
  resize();
  syncPopulation();
  updateClock();
  updateTab();
  applyGlass();
  renderShortcuts();
  renderNotes();
  syncTweaks();
}

/* =========================================================================
   Boot
   ========================================================================= */

const LAST_SHOWN_KEY = "asciiNewtab.lastShown";

function rememberShown(id) {
  try {
    localStorage.setItem(LAST_SHOWN_KEY, id);
  } catch {
    /* best effort */
  }
}

function chooseAnimalForThisTab() {
  if (!settings.random) return settings.animal;
  let lastShown = null;
  try {
    lastShown = localStorage.getItem(LAST_SHOWN_KEY);
  } catch {
    lastShown = null;
  }
  // never show the same animal twice in a row
  return pick(ANIMALS.filter((a) => a.id !== lastShown)).id;
}

function isTyping(el) {
  return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

async function boot() {
  await Promise.all([loadSettings(), loadMedia(), loadNotes()]);
  try {
    await Promise.all([document.fonts.load('600 12px "Geist Mono"'), document.fonts.load('450 16px "Geist"')]);
  } catch {
    /* fall back to system fonts */
  }

  current = chooseAnimalForThisTab();
  rememberShown(current);
  resize();
  syncPopulation(true);

  buildTweaks();
  syncTweaks();
  setupComposer();
  setupLinks();
  setupShortcutMenu();
  setupNotes();
  applyGlass();
  renderShortcuts();
  updateTab();
  updateClock();
  setInterval(updateClock, 1000);

  window.addEventListener("resize", () => {
    resize();
    syncPopulation();
  });

  // taps on empty space feed or startle the animals
  window.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || !ev.isPrimary) return;
    if (ev.target.closest(".glass, .tweaks, .note, a, button, input, label")) return;
    if (document.activeElement && isTyping(document.activeElement)) document.activeElement.blur();
    tap(ev.clientX * R.dpr, ev.clientY * R.dpr);
  });

  window.addEventListener("pointermove", (ev) => {
    pointer.x = ev.clientX * R.dpr;
    pointer.y = ev.clientY * R.dpr;
    pointer.active = true;
  });
  document.addEventListener("pointerleave", () => (pointer.active = false));
  window.addEventListener("blur", () => (pointer.active = false));

  document.addEventListener("keydown", (ev) => {
    if (isTyping(document.activeElement) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "/") {
      ev.preventDefault();
      $("query").focus();
      return;
    }
    if ((ev.key === "n" || ev.key === "N") && !$("tweaks").open) {
      ev.preventDefault();
      addNote();
      return;
    }
    const n = ev.key === "0" ? 10 : parseInt(ev.key, 10);
    if (n >= 1 && n <= ANIMALS.length) {
      switchAnimal(ANIMALS[n - 1].id);
      syncTweaks();
    }
  });

  if (hasChromeStorage) {
    // keep multiple open new tabs in step
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[NOTES_KEY]) {
        const next = changes[NOTES_KEY].newValue;
        if (next && (next.savedAt || 0) > notesSavedAt) {
          notes = cleanNotes(next.notes);
          notesSavedAt = next.savedAt;
          renderNotes();
        }
      }
      if (area === "local" && changes[MEDIA_KEY]) {
        const next = changes[MEDIA_KEY].newValue || {};
        if (JSON.stringify(next) !== JSON.stringify(media)) {
          media = next;
          renderShortcuts();
          renderLinkList();
          updateTab();
          syncTweaks();
        }
      }
      if (!changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue;
      // our own writes come back here too, as does the second copy of each write (sync and local)
      if (!next || (next.savedAt || 0) <= (settings.savedAt || 0)) return;
      const prevAnimal = settings.animal;
      const prevCell = settings.cell;
      settings = mergeSettings(next);
      if (settings.cell !== prevCell) resize();
      if (!settings.random && settings.animal !== prevAnimal) showAnimal(settings.animal);
      syncPopulation();
      updateClock();
      updateTab();
      applyGlass();
      renderShortcuts();
      renderNotes();
      renderLinkList();
      syncTweaks();
    });
  }

  requestAnimationFrame(frame);
}

boot();
