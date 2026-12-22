// Hardscaping page: a sloping yard becomes a patio, cut away at the front so the base shows.
// window.patioPainter(canvas) returns paint(T). T runs 0 to 5, one unit per step:
// walk the property, define the scope, prepare the ground, set the stone, finish.
// Units are feet: x runs along the wall, z towards the viewer, y up from the finished patio.
window.patioPainter = canvas => {
  const g = canvas.getContext('2d');
  const W = 22, D = 16, BANK = 4.2, FACE = 5.1, UP = 2.9, DIG = -1, BASE = -.4, DEEP = -3;
  const TH = .66, PH = .47, cT = Math.cos(TH), sT = Math.sin(TH), cP = Math.cos(PH), sP = Math.sin(PH);

  // Fixed randomness, so every frame draws the same stones and leaves
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out = v => 1 - Math.pow(1 - clamp(v), 3);
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const mix = (a, b, k) => a + (b - a) * k;
  const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const span = (P, a, b) => clamp((P - a) / (b - a));
  const part = (P, i, n, w = .35) => clamp((P - (n > 1 ? i / (n - 1) : 0) * (1 - w)) / w);

  let K = 1, OX = 0, OY = 0;
  const px = (x, y, z) => [(x * cT - z * sT) * K + OX, (x * sT * sP - y * cP + z * cT * sP) * K + OY];
  const tone = (c, k = 1, a = 1) => `rgba(${c.map(v => Math.round(clamp(v * k, 0, 255))).join()},${a})`;
  const trace = pts => { g.beginPath(); pts.forEach((p, i) => { const q = px(...p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); };
  const poly = (pts, fill, line, w = .03) => {
    trace(pts); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = Math.max(.5, K * w); g.lineJoin = 'round'; g.stroke(); }
  };
  const EDGE = 'rgba(52,40,30,.45)', TOP = 1.06, FRONT = .95, SIDE = .78;
  // A box: only its top, front and right sides can ever be seen from here
  const box = (x, y, z, w, h, d, c, line = EDGE) => {
    const X = x + w, Y = y + h, Z = z + d;
    poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], tone(c, TOP), line);
    poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], tone(c, FRONT), line);
    poly([[X, y, z], [X, y, Z], [X, Y, Z], [X, Y, z]], tone(c, SIDE), line);
  };
  const flat = (o, u, v, fn) => {
    const a = px(...o), b = px(o[0] + u[0], o[1] + u[1], o[2] + u[2]), c = px(o[0] + v[0], o[1] + v[1], o[2] + v[2]);
    g.save(); g.transform(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]); fn(); g.restore();
  };
  const onZ = (z, fn) => flat([0, 0, z], [1, 0, 0], [0, 1, 0], fn);  // facing the viewer: (x, y)
  const onX = (x, fn) => flat([x, 0, 0], [0, 0, 1], [0, 1, 0], fn);  // facing right: (z, y)
  const onY = (y, fn) => flat([0, y, 0], [1, 0, 0], [0, 0, 1], fn);  // facing up: (x, z)
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dot = (x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };

  const arrive = (p, fn, from = 1.6) => {
    if (p <= 0) return;
    if (p >= 1) return fn();
    g.save(); g.globalAlpha *= clamp(p * 2.2); g.translate(0, -(1 - out(p)) * from * K * cP); fn(); g.restore();
  };

  const GRASS = [128, 152, 84], SOIL = [126, 86, 56], MULCH = [92, 60, 42], GRAVEL = [176, 170, 160], SAND = [214, 192, 150];
  const WICKER = [112, 82, 58], LINEN = [222, 210, 190], RED = 'rgb(208,32,42)';
  const STONES = [[158, 148, 134], [142, 134, 124], [172, 158, 138], [128, 122, 116], [164, 146, 124], [150, 144, 138]];
  const PAVE = [[182, 172, 158], [168, 160, 150], [194, 180, 160], [158, 152, 146], [186, 168, 148], [174, 168, 162]];

  // ---- Worked out once
  const pick = a => a[Math.floor(rnd() * a.length)];
  const cut = (from, to, min, max, colours) => {
    const row = [];
    for (let x = from; x < to - .01;) { let w = min + rnd() * (max - min); if (to - x - w < min * .7) w = to - x; row.push([x, w, pick(colours), .93 + rnd() * .14]); x += w; }
    return row;
  };
  const COURSE = .55, N = 6;
  const runs = [[0, 15.3], [19.7, W]].map(([a, b]) => ({ a, b, rows: Array.from({ length: N }, () => cut(a, b, .9, 1.9, STONES)), cap: cut(a, b, 1.8, 2.6, [[196, 188, 174], [188, 180, 168]]) }));
  const pavers = []; // rows laid from the wall towards the viewer
  for (let z = FACE; z < D - .01;) { let d = [.9, 1.25, 1.05][pavers.length % 3]; if (D - z - d < .6) d = D - z; pavers.push([z, d, cut(0, W, 1, 2.2, PAVE)]); z += d; }
  const tufts = Array.from({ length: 330 }, () => [rnd() * W, rnd() * D, .7 + rnd() * .6]);
  const clods = Array.from({ length: 240 }, () => [rnd() * W, rnd() * D, .05 + rnd() * .12, .75 + rnd() * .5]);
  const pebbles = Array.from({ length: 900 }, () => [rnd() * W, FACE + rnd() * (D - FACE), .05 + rnd() * .09, .78 + rnd() * .4]);
  const rocks = Array.from({ length: 60 }, () => [rnd(), rnd(), .1 + rnd() * .24, rnd()]);
  const leaves = Array.from({ length: 70 }, () => { const a = rnd() * 7, r = Math.sqrt(rnd()); return [Math.cos(a) * r, Math.sin(a) * r, rnd()]; });
  const blades = Array.from({ length: 34 }, () => [rnd() * 2 - 1, .7 + rnd() * .4, rnd()]);

  let last = 0;

  // ---- The ground: a slope that is cut into two levels, front to back
  const natural = z => 3.35 * (1 - ease(z / D * .94 + .03)) + .12 * Math.sin(z * .9) - .02;
  const level = z => z < BANK ? UP : DIG;
  const dug = (z, e) => ease((e * 1.32 - (D - z) / D) / .3);
  const height = (z, e) => mix(natural(z), level(z), dug(z, e));
  const zs = [...Array.from({ length: 41 }, (_, i) => i * D / 40), BANK - .001, BANK + .001].sort((a, b) => a - b);

  const earth = e => {
    const hs = zs.map(z => height(z, e));
    for (let i = 0; i < zs.length - 1; i++) {
      const a = zs[i], b = zs[i + 1], drop = clamp((hs[i] - hs[i + 1]) / Math.max(.02, b - a) / 3), k = dug((a + b) / 2, e);
      const c = tone(blend(GRASS, SOIL, clamp(k * 3)), 1.06 - drop * .3);
      poly([[0, hs[i], a], [W, hs[i], a], [W, hs[i + 1], b], [0, hs[i + 1], b]], c, c, .02);
    }
    for (const [x, z, s] of tufts) {
      if (dug(z, e) > .1) continue;
      const [X, Y] = px(x, height(z, e), z); g.strokeStyle = s > 1 ? 'rgba(88,116,52,.7)' : 'rgba(168,188,112,.75)'; g.lineWidth = Math.max(.5, K * .035);
      g.beginPath(); g.moveTo(X - .07 * K, Y - .16 * s * K); g.lineTo(X, Y); g.lineTo(X + .08 * K, Y - .19 * s * K); g.stroke();
    }
    for (const [x, z, r, k] of clods) if (dug(z, e) > .5) { const [X, Y] = px(x, height(z, e), z); dot(X, Y, r * K, r * .55 * K, tone(SOIL, k)); }
    // Cut faces
    const face = (pts, k, on, len) => {
      g.save(); trace(pts); g.closePath(); g.clip();
      on(() => {
        const s = g.createLinearGradient(0, 3, 0, DEEP); s.addColorStop(0, tone(SOIL, k * 1.06)); s.addColorStop(.55, tone([116, 78, 50], k)); s.addColorStop(1, tone([92, 62, 42], k));
        g.fillStyle = s; g.fillRect(-1, DEEP - 1, len + 2, 9);
        g.strokeStyle = tone([170, 124, 84], k, .3); g.lineWidth = .06;
        for (let i = 0; i < 3; i++) { g.beginPath(); for (let u = 0; u <= len; u += .5) g.lineTo(u, -1.5 - i * .55 + Math.sin(u * .5 + i * 2) * .13); g.stroke(); }
        for (const [u, v, r, t] of rocks) dot(u * len, DEEP + .2 + v * 4.6, r, r * .62, tone([164, 148, 128], k * (.75 + t * .35)), t * .8 - .4);
      });
      g.restore(); trace(pts); g.closePath(); g.strokeStyle = EDGE; g.lineWidth = Math.max(.5, K * .035); g.stroke();
    };
    const hD = hs[hs.length - 1];
    face([[0, DEEP, D], [W, DEEP, D], [W, hD, D], [0, hD, D]], .95, fn => onZ(D, fn), W);
    face([[W, DEEP, D], [W, DEEP, 0], ...zs.map((z, i) => [W, hs[i], z])], .78, fn => onX(W, fn), D);
    // Turf along the cut edges
    g.lineCap = 'butt';
    const turf = pts => { trace(pts); g.strokeStyle = tone(GRASS, .86); g.lineWidth = K * .2; g.stroke(); };
    const lawn = zs.filter(z => dug(z, e) < .1);
    if (lawn.length > 1) turf(lawn.map(z => [W, height(z, e) - .08, z]));
    if (dug(D, e) < .1) turf([[0, hD - .08, D], [W, hD - .08, D]]);
  };

  // ---- Walk the property: flags, and the way the water runs
  const FLAGS = [[.8, 5.4], [21.2, 5.4], [.8, 15.2], [21.2, 15.2]];
  const walk = (P, fade) => {
    if (P <= 0 || fade <= 0) return;
    const flow = 1 - span(last, 1, 1.35);
    const at = (x, z) => [x, natural(z) + .05, z];
    g.save(); g.globalAlpha = fade; g.lineCap = 'round'; g.lineJoin = 'round';
    [4.5, 11, 17.5].forEach((x, i) => {
      const p = ease(part(span(P, .35, 1), i, 3, .7)); if (p <= 0 || flow <= 0) return;
      g.globalAlpha = fade * flow;
      const pts = []; for (let u = 0; u <= p; u += .02) { const z = 2 + u * 11.5; pts.push(at(x + Math.sin(u * 7) * .55, z)); }
      if (pts.length < 2) return;
      trace(pts); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = K * .34; g.stroke();
      trace(pts); g.strokeStyle = 'rgb(52,112,176)'; g.lineWidth = K * .17; g.stroke();
      const [x1, , z1] = pts[pts.length - 1];
      trace([at(x1 - .5, z1 - .55), at(x1, z1 + .1), at(x1 + .5, z1 - .55)]); g.stroke();
    });
    g.globalAlpha = fade;
    FLAGS.forEach(([x, z], i) => arrive(part(span(P, 0, .55), i, 4, .4), () => {
      const y = natural(z);
      box(x - .06, y - .1, z - .06, .12, 2.1, .12, [196, 156, 106]);
      poly([[x, y + 2, z], [x + 1.1, y + 1.7, z], [x, y + 1.35, z]], RED);
    }));
    g.restore();
  };

  // ---- Define the scope: the layout strung and marked on the grass
  const PIT = [9, 11.4], R = 2.1;
  const scope = (P, fade) => {
    if (P <= 0 || fade <= 0) return;
    const line = (pts, p, c, w, lift = .06) => {
      const fine = []; for (let i = 1; i < pts.length; i++) for (let k = 0; k < 14; k++) fine.push([mix(pts[i - 1][0], pts[i][0], k / 14), mix(pts[i - 1][1], pts[i][1], k / 14)]);
      fine.push(pts[pts.length - 1]);
      const n = Math.ceil(fine.length * clamp(p)); if (n < 2) return;
      trace(fine.slice(0, n).map(([x, z]) => [x, natural(z) + lift, z])); g.strokeStyle = c; g.lineWidth = K * w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
    };
    const white = 'rgb(255,253,246)', ring = Array.from({ length: 25 }, (_, i) => [PIT[0] + Math.cos(i / 24 * 6.2832) * R, PIT[1] + Math.sin(i / 24 * 6.2832) * R]);
    g.save(); g.globalAlpha = fade * .22 * span(P, .3, .7);
    poly([...zs.filter(z => z >= 5.4 && z <= 15.2).map(z => [.8, natural(z) + .05, z]), ...zs.filter(z => z >= 5.4 && z <= 15.2).reverse().map(z => [21.2, natural(z) + .05, z])], white);
    g.globalAlpha = fade;
    line([FLAGS[0], FLAGS[1], FLAGS[3], FLAGS[2], FLAGS[0]], span(P, 0, .5), white, .15);
    line([[.8, 4.3], [15.3, 4.3], [15.3, 5.4]], span(P, .35, .65), white, .15); line([[21.2, 4.3], [19.7, 4.3], [19.7, 5.4]], span(P, .4, .65), white, .15);
    line([[15.4, 4.3], [15.4, 8.6], [19.6, 8.6], [19.6, 4.3]], span(P, .5, .8), white, .15);
    [5.4, 6.45, 7.5].forEach((z, i) => line([[15.4, z], [19.6, z]], span(P, .65 + i * .05, .85 + i * .05), white, .1));
    line(ring, span(P, .7, 1), RED, .16);
    line([FLAGS[0], FLAGS[1], FLAGS[3], FLAGS[2], FLAGS[0]], span(P, .1, .6), 'rgba(208,32,42,.85)', .05, 1);
    g.restore();
  };

  // ---- Prepare the ground: drain, then a compacted base from the bank forward
  const layer = (y0, y1, z1, c, dots, back = FACE - .9) => {
    if (z1 <= FACE + .02) return;
    poly([[0, y1, back], [W, y1, back], [W, y1, z1], [0, y1, z1]], tone(c, 1.04));
    if (dots) onY(y1, () => pebbles.forEach(([x, z, r, k]) => { if (z < z1 - .1) dot(x, z, r, r, tone(c, k)); }));
    poly([[0, y0, z1], [W, y0, z1], [W, y1, z1], [0, y1, z1]], tone(c, .93), EDGE);
    poly([[W, y0, FACE], [W, y0, z1], [W, y1, z1], [W, y1, FACE]], tone(c, .78), EDGE);
    if (dots) {
      onX(W, () => pebbles.forEach(([x, z, r, k]) => { if (z < z1 - .1) dot(z, mix(y0 + .08, y1 - .08, x / W), r, r * .8, tone(c, k * .8)); }));
      if (z1 >= D) onZ(D, () => pebbles.forEach(([x, z, r, k]) => dot(x, mix(y0 + .08, y1 - .08, (z - FACE) / (D - FACE)), r, r * .8, tone(c, k * .95))));
    }
  };
  const drain = p => {
    if (p <= 0) return;
    const x1 = W * out(p), z = 5.75, y = DIG + .2;
    g.lineCap = 'butt'; trace([[0, y, z], [x1, y, z]]); g.strokeStyle = 'rgba(40,30,24,.5)'; g.lineWidth = K * .46; g.stroke();
    trace([[0, y, z], [x1, y, z]]); g.strokeStyle = 'rgb(236,236,230)'; g.lineWidth = K * .38; g.stroke();
    for (let x = .5; x < x1; x += .7) { const [X, Y] = px(x, y + .08, z); dot(X, Y, K * .05, K * .04, 'rgb(90,90,88)'); }
  };
  const drainEnd = () => onX(W, () => { dot(5.75, DIG + .22, .24, .24, 'rgb(236,236,230)'); dot(5.75, DIG + .22, .16, .16, 'rgb(44,40,38)'); });

  // ---- Set the stone
  const wall = (r, P, from = 0) => {
    for (let i = from; i < N; i++) arrive(part(P, i, N + 1, .32), () => {
      const y = BASE + i * COURSE;
      box(r.a, y, BANK, r.b - r.a, COURSE, FACE - BANK, [150, 142, 130]);
      onZ(FACE, () => r.rows[i].forEach(([x, w, c, k]) => {
        rect(x, y, w, COURSE, tone(c, .5)); rect(x + .03, y + .035, w - .06, COURSE - .06, tone(c, k * .95));
        rect(x + .03, y + COURSE - .1, w - .06, .07, 'rgba(255,248,232,.2)'); rect(x + w * .3, y + .16, w * .34, .05, 'rgba(60,48,38,.16)');
      }));
    }, 1.2);
    arrive(part(P, N, N + 1, .32), () => r.cap.forEach(([x, w, c]) => box(x, UP, BANK - .1, w, .2, FACE - BANK + .25, c)), 1.2);
  };
  const steps = P => {
    arrive(part(P, 3, 4, .45), () => box(15.3, UP - .58, BANK - .35, 4.4, .6, .4, [198, 190, 176]));
    for (let i = 0; i < 4; i++) arrive(part(P, 3 - i, 4, .45), () => {
      const y = UP - (i + 1) * .58, z = BANK + i * 1.1;
      box(15.4, BASE, z, 4.2, y - .18 - BASE, 1.12, STONES[i % 3]);
      onZ(z + 1.12, () => { for (let j = 0; j < 3; j++) rect(15.4 + 1.4 * j, Math.max(0, y - .58), .05, .4, 'rgba(52,40,30,.35)'); });
      box(15.32, y - .18, z - .02, 4.36, .18, 1.24, [198, 190, 176]);
    });
  };
  const paving = P => {
    if (P <= 0) return;
    const n = pavers.length, rows = P * n, z1 = Math.min(D, pavers[Math.min(n - 1, Math.floor(rows))][0] + (rows >= n ? 9 : 0));
    layer(BASE, -.2, Math.min(D, z1 + (z1 < D ? .6 : 0)), SAND, false, FACE);
    pavers.forEach(([z, d, row], i) => {
      const p = clamp(rows - i); if (p <= 0) return;
      onY(0, () => row.forEach(([x, w, c, k]) => {
        const q = clamp(p * 2.6 - x / W * 1.6); if (q <= 0) return;
        g.globalAlpha = q; rect(x, z, w, d, 'rgb(112,102,92)'); rect(x + .035, z + .035, w - .07, d - .07, tone(c, k * 1.02));
        rect(x + .035, z + .035, w - .07, .06, 'rgba(255,250,238,.3)'); g.globalAlpha = 1;
      }));
      const last = row[row.length - 1]; if (p >= 1) onX(W, () => { rect(z, -.2, d, .2, tone(last[2], .55)); rect(z + .03, -.2, d - .06, .18, tone(last[2], .8)); });
      if (i === n - 1 && p >= 1) onZ(D, () => row.forEach(([x, w, c, k]) => { rect(x, -.2, w, .2, tone(c, .6)); rect(x + .03, -.2, w - .06, .18, tone(c, k * .93)); }));
    });
  };
  const pit = P => {
    if (P <= 0) return;
    const [cx, cz] = PIT, n = 22, h = .46;
    { const [X, Y] = px(cx, 0, cz); g.globalAlpha = .25 * clamp(P * 2); dot(X + .3 * K, Y + .1 * K, R * 1.15 * K, R * .55 * K, 'rgb(40,28,20)'); g.globalAlpha = 1; }
    for (let i = 0; i < 3; i++) arrive(part(P, i, 4, .4), () => {
      for (let j = 0; j < n; j++) {
        const o = i % 2 * .5, a = (j + o) / n * 6.2832, b = (j + 1 + o) / n * 6.2832, m = (a + b) / 2, f = Math.cos(m) * sT + Math.sin(m) * cT;
        if (f < -.12) continue;
        const c = STONES[(j * 5 + i * 3) % 6], q = (t, y) => [cx + Math.cos(t) * R, y, cz + Math.sin(t) * R];
        poly([q(a, i * h), q(b, i * h), q(b, i * h + h), q(a, i * h + h)], tone(c, .74 + .26 * clamp(Math.sin(m)) + .02 * (j % 3)), 'rgba(52,40,30,.6)', .05);
      }
    }, 1);
    arrive(part(P, 3, 4, .4), () => {
      const y = 3 * h, lip = (r0, y0, y1, c) => { const e = Array.from({ length: 41 }, (_, i) => -.7 + i / 40 * 3.75); poly([...e.map(a => [cx + Math.cos(a) * r0, y0, cz + Math.sin(a) * r0]), ...e.reverse().map(a => [cx + Math.cos(a) * r0, y1, cz + Math.sin(a) * r0])], c, EDGE); };
      lip(R + .2, y, y + .2, tone([188, 180, 166], .86));
      onY(y + .2, () => {
        dot(cx, cz, R + .2, R + .2, 'rgb(204,196,182)');
        g.strokeStyle = 'rgba(60,48,38,.4)'; g.lineWidth = .05;
        for (let j = 0; j < 14; j++) { const a = j / 14 * 6.2832; g.beginPath(); g.moveTo(cx + Math.cos(a) * 1.4, cz + Math.sin(a) * 1.4); g.lineTo(cx + Math.cos(a) * (R + .2), cz + Math.sin(a) * (R + .2)); g.stroke(); }
        g.beginPath(); g.arc(cx, cz, R + .2, 0, 7); g.stroke(); dot(cx, cz, 1.45, 1.45, 'rgb(48,38,32)'); dot(cx + .12, cz + .14, 1.2, 1.2, 'rgb(30,24,21)');
        for (let j = 0; j < 40; j++) { const [u, v, t] = leaves[j]; dot(cx + u * 1.1, cz + v * 1.1, .17, .14, tone([88, 66, 54], .6 + t * .7), t * 3); }
      });
    }, 1);
  };

  // ---- Planting and furniture
  const bush = (x, y, z, s, c, bloom) => {
    const [X, Y] = px(x, y, z), q = s * K;
    dot(X + q * .1, Y, q * .95, q * .3, 'rgba(40,30,20,.28)'); dot(X, Y - q * .62, q * .8, q * .62, tone(c, .62));
    for (const [u, v, t] of leaves) dot(X + u * q * .9, Y - q * .66 + v * q * .68, q * .19, q * .12, tone(c, .78 + t * .3 - v * .24 - u * .08), t * 3);
    if (bloom) for (let i = 0; i < 9; i++) { const [u, v, t] = leaves[i * 3 + 2]; dot(X + u * q * .78, Y - q * .76 + v * q * .55, q * .23, q * .2, tone([210, 206, 186], .92)); dot(X + u * q * .78 - q * .03, Y - q * .79 + v * q * .55, q * .18, q * .15, tone(bloom, .97 + t * .05)); }
  };
  const reeds = (x, y, z, s) => {
    const [X, Y] = px(x, y, z), q = s * K; g.lineCap = 'round';
    for (const [u, h, t] of blades) {
      const ex = X + u * q * .75, ey = Y - h * q * 1.5 * (1 - u * u * .3); g.strokeStyle = tone([150, 152, 84], .72 + t * .42); g.lineWidth = Math.max(.6, q * .035);
      g.beginPath(); g.moveTo(X + u * q * .15, Y); g.quadraticCurveTo(X + u * q * .2, Y - h * q, ex, ey); g.stroke();
      if (t > .45) dot(ex, ey, q * .045, q * .15, tone([206, 176, 122], .85 + t * .2), u * .8);
    }
  };
  const tree = () => {
    const x = 3.2, z = 1.5, y = 2.95, [X, Y] = px(x, y, z), q = K; g.lineCap = 'round'; g.strokeStyle = 'rgb(104,78,58)';
    [[0, 0, .05, 2.6, .3], [.03, 1.7, -.75, 3.4, .16], [.04, 1.9, .85, 3.6, .16]].forEach(([a, b, c, d, w]) => { g.lineWidth = w * q; g.beginPath(); g.moveTo(X + a * q, Y - b * q); g.lineTo(X + c * q, Y - d * q); g.stroke(); });
    [[-.95, 3.7, 1], [.95, 3.9, 1.05], [0, 4.6, 1.25], [.1, 3.5, .85]].forEach(([u, v, s], k) => {
      dot(X + u * q, Y - v * q, s * q * .92, s * q * .82, tone([112, 136, 70], .8));
      for (const [a, b, t] of leaves) dot(X + (u + a * s) * q, Y - (v - b * s * .88) * q, .2 * q, .13 * q, tone([132, 156, 78], .74 + t * .32 - b * .2 + k * .02), t * 3);
    });
  };
  const boulder = (x, y, z, s) => {
    const [X, Y] = px(x, y, z), q = s * K, p = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(X + a * q, Y - b * q) : g.moveTo(X + a * q, Y - b * q)); g.closePath(); g.fill(); };
    p([[-1, 0], [-.9, .5], [-.35, .92], [.4, .86], [.92, .4], [.95, 0], [.3, -.2], [-.5, -.18]], 'rgb(134,126,116)'); p([[-.9, .5], [-.35, .92], [.4, .86], [.1, .55], [-.5, .42]], 'rgb(176,168,154)'); p([[.4, .86], [.92, .4], [.95, 0], [.3, -.2], [.1, .55]], 'rgb(112,104,96)');
  };
  const terrace = P => {
    const p = span(P, 0, .4);
    if (p > 0) {
      const f = clamp(p * 1.4); g.globalAlpha = f;
      onY(UP + .02, () => { rect(0, 0, W, 2.3, tone(GRASS)); rect(0, 2.3, 15.3, BANK - 2.3, tone(MULCH)); rect(19.7, 2.3, W - 19.7, BANK - 2.3, tone(MULCH)); for (let i = 0; i < 4; i++) { rect(15.45, .05 + i * 1.05, 4.1, .95, 'rgb(128,118,106)'); rect(15.5, .1 + i * 1.05, 4, .85, tone(PAVE[i])); } });
      onX(W, () => rect(0, UP - .2, 2.3, .2, tone(GRASS, .8)));
      tufts.forEach(([x, z, s]) => { if (z > 2.2 || (x > 15.2 && x < 19.8)) return; const [X, Y] = px(x, UP, z); g.strokeStyle = s > 1 ? 'rgba(88,116,52,.7)' : 'rgba(168,188,112,.75)'; g.lineWidth = Math.max(.5, K * .035); g.beginPath(); g.moveTo(X - .07 * K, Y - .16 * s * K); g.lineTo(X, Y); g.lineTo(X + .08 * K, Y - .19 * s * K); g.stroke(); });
      g.globalAlpha = 1;
    }
  };
  const planting = P => {
    const y = UP, G = [96, 128, 70], items = [
      () => reeds(1.2, y, 3.3, 1.35), () => bush(4.7, y, 3.3, 1.05, G, [252, 250, 240]), () => boulder(6.9, y, 3.2, .85), () => bush(8.7, y, 3.35, .8, [124, 104, 132]),
      () => reeds(10.7, y, 3.2, 1.4), () => bush(12.9, y, 3.3, 1.05, G, [252, 250, 240]), () => bush(14.6, y, 3.4, .62, [128, 148, 76]), () => bush(20.9, y, 3.2, .95, [112, 140, 72])];
    items.forEach((fn, i) => arrive(part(span(P, .06, .5), i, items.length, .35), fn));
  };
  // A seat; face says which way it looks: 'x' right, 'z' towards the viewer, '-x' away to the left
  const seat = (x, z, w, d, face, pillow) => {
    const a = .5, H = 1.55, B = 2.25, c = WICKER, cu = LINEN, soft = 'rgba(90,72,54,.4)';
    const arm = (X, Z, ww, dd) => box(X, 0, Z, ww, H, dd, c);
    if (face === 'z') {
      box(x, 0, z, w, B, a, c); arm(x, z, a, d); box(x + a, 0, z + a, w - 2 * a, .8, d - a, c);
      const n = Math.max(1, Math.round((w - 2 * a) / 2)), u = (w - 2 * a) / n;
      for (let i = 0; i < n; i++) box(x + a + i * u + .02, .8, z + a, u - .04, 1.55, .5, cu, soft);
      for (let i = 0; i < n; i++) box(x + a + i * u + .02, .8, z + a + .45, u - .04, .42, d - a - .45, cu, soft);
      if (pillow) box(x + a + .12, 1.24, z + a + .5, .95, .9, .3, pillow, soft);
      arm(x + w - a, z, a, d);
    } else if (face === 'x') {
      box(x, 0, z, a, B, d, c); arm(x, z, w, a); box(x + a, 0, z + a, w - a, .8, d - 2 * a, c);
      const n = Math.max(1, Math.round((d - 2 * a) / 2)), u = (d - 2 * a) / n;
      for (let i = 0; i < n; i++) box(x + a, .8, z + a + i * u + .02, .5, 1.55, u - .04, cu, soft);
      for (let i = 0; i < n; i++) box(x + a + .45, .8, z + a + i * u + .02, w - a - .45, .42, u - .04, cu, soft);
      if (pillow) box(x + a + .5, 1.24, z + a + .15, .3, .9, .95, pillow, soft);
      arm(x, z + d - a, w, a);
    } else {
      arm(x, z, w, a); box(x, 0, z + a, w - a, .8, d - 2 * a, c); box(x, .8, z + a, w - a - .45, .42, d - 2 * a, cu, soft); box(x + w - a - .5, .8, z + a, .5, 1.55, d - 2 * a, cu, soft);
      arm(x, z + d - a, w, a); box(x + w - a, 0, z, a, B, d, c);
      onX(x + w, () => { g.strokeStyle = 'rgba(40,26,18,.28)'; g.lineWidth = .04; for (let v = .3; v < B; v += .28) { g.beginPath(); g.moveTo(z + .05, v); g.lineTo(z + d - .05, v); g.stroke(); } });
    }
  };
  const planter = () => {
    const [X, Y] = px(13.6, 0, 6.5), q = K; dot(X + .1 * q, Y, .85 * q, .32 * q, 'rgba(40,28,20,.3)');
    const s = g.createLinearGradient(X - .75 * q, 0, X + .75 * q, 0); s.addColorStop(0, 'rgb(116,106,98)'); s.addColorStop(1, 'rgb(62,56,52)');
    g.fillStyle = s; g.beginPath(); g.moveTo(X - .45 * q, Y + .1 * q); g.lineTo(X - .75 * q, Y - 1.3 * q); g.lineTo(X + .75 * q, Y - 1.3 * q); g.lineTo(X + .45 * q, Y + .1 * q); g.closePath(); g.fill();
    dot(X, Y - 1.3 * q, .75 * q, .27 * q, 'rgb(74,58,46)'); bush(13.6, 1.3 / cP, 6.5, .95, [96, 128, 70], [252, 250, 240]);
  };

  // ---- Evening: the yard dims, then the wall lights and the fire come up
  const spot = (x, y, z, rx, ry, a, mode = 'lighter') => {
    const [X, Y] = px(x, y, z); g.save(); g.globalCompositeOperation = mode; g.translate(X, Y); g.scale(rx * K, ry * K);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, `rgba(255,176,84,${a})`); s.addColorStop(.4, `rgba(255,150,60,${a * .42})`); s.addColorStop(1, 'rgba(255,130,40,0)');
    g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore();
  };
  const dusk = P => {
    const p = ease(span(P, .42, .75)); if (p <= 0) return;
    g.save(); g.globalCompositeOperation = 'source-atop'; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(44,30,46,${.27 * p})`; g.fillRect(0, 0, canvas.width, canvas.height); g.restore();
    const l = ease(span(P, .55, .85)); if (l <= 0) return;
    [2, 6, 10, 14, 20.9].forEach(x => { spot(x, 2.1, FACE + .05, .95, 1.05, .62 * l); spot(x, .02, FACE + .7, 1.3, .55, .3 * l); const [X, Y] = px(x, 2.78, FACE + .06); dot(X, Y, .2 * K, .07 * K, `rgba(255,240,205,${l})`); });
    for (let i = 0; i < 4; i++) spot(17.5, UP - (i + 1) * .58 - .3, BANK + i * 1.1 + 1.2, 1.7, .4, .42 * l);
  };
  const wob = (t, s) => Math.sin(t * 7.3 + s) * .5 + Math.sin(t * 11.9 + s * 2.7) * .3 + Math.sin(t * 4.1 + s * 1.3) * .2;
  const tongues = Array.from({ length: 13 }, (_, i) => [(i % 7 - 3) / 3 * .8 + (rnd() - .5) * .14, .9 + rnd() * .5, rnd() * 9, i < 7 ? 1 : .62]);
  const fire = (P, t) => {
    const p = ease(span(P, .6, .95)); if (p <= 0) return;
    const f = p * (1 + wob(t, 0) * .1), [X, Y] = px(PIT[0], 1.5, PIT[1]);
    spot(PIT[0], .3, PIT[1], 7.4, 3.8, .5 * f, 'source-atop'); spot(PIT[0], 1.6, PIT[1], 2, 1.3, .6 * f);
    for (const [c0, c1, c2, w, k] of [['rgba(236,84,18,.9)', 'rgba(242,96,22,.78)', 'rgba(232,70,16,0)', 1, 1], ['rgba(255,176,46,.95)', 'rgba(255,146,30,.85)', 'rgba(255,120,24,0)', .68, .76], ['rgba(255,246,206,.98)', 'rgba(255,214,104,.9)', 'rgba(255,180,60,0)', .36, .5]])
      for (const [u, h, s, z] of tongues) {
        const tall = h * k * z * 2.5 * p * (1 - u * u * .62) * (1 + wob(t, s) * .26) * K, wide = .42 * w * (.7 + z * .3) * K, x = X + u * K, y = Y + (z < 1 ? .28 : .02) * K, lean = wob(t * .8, s + 3) * .26 * K - u * .35 * K;
        const a = g.createLinearGradient(0, y, 0, y - tall); a.addColorStop(0, c0); a.addColorStop(.55, c1); a.addColorStop(1, c2);
        g.fillStyle = a; g.beginPath(); g.moveTo(x - wide * .6, y); g.bezierCurveTo(x - wide * 1.25, y - tall * .35, x - wide * .2 + lean * .3, y - tall * .6, x + lean, y - tall);
        g.bezierCurveTo(x + wide * .45 + lean * .4, y - tall * .62, x + wide * 1.2, y - tall * .3, x + wide * .6, y); g.quadraticCurveTo(x, y + wide * .4, x - wide * .6, y); g.fill();
      }
    for (let i = 0; i < 7; i++) { const q = (t * (.38 + i * .03) + i * .37) % 1, x = X + (Math.sin(i * 5 + q * 5) * .7) * K, y = Y - (1 + q * 3.2) * K; dot(x, y, .045 * K, .045 * K, `rgba(255,${190 - q * 80 | 0},90,${(1 - q) * p * .9})`); }
  };

  // ---- Fit to the canvas and paint
  const view = { l: -10.2, r: 17.75, t: -7.5, b: 14.75 };
  canvas.style.aspectRatio = `${view.r - view.l}/${view.b - view.t}`;
  const paint = at => {
    last = at;
    const w = canvas.clientWidth, r = Math.min(2, devicePixelRatio || 1); if (!w) return;
    const cw = Math.round(w * r), ch = Math.round(cw * (view.b - view.t) / (view.r - view.l));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    K = cw / (view.r - view.l); OX = -view.l * K; OY = -view.t * K;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cw, ch);
    const P = i => clamp((at - i) / .999), A = P(2), S = P(3), F = P(4), base = span(A, .6, 1);
    earth(span(A, .04, .52));
    terrace(F); tree(); planting(F);
    walk(P(0), 1 - span(A, 0, .12)); scope(P(1), 1 - span(A, 0, .12));
    drain(span(A, .5, .64)); layer(DIG, BASE, mix(FACE, D, ease(base)), GRAVEL, true);
    if (A > .6) drainEnd();
    const up = span(S, 0, .45);
    runs.forEach(q => wall(q, up)); paving(span(S, .34, .84)); steps(span(S, .32, .6)); if (S > .32) wall(runs[1], up, 1);
    arrive(span(F, .02, .2), () => seat(.9, 8.3, 2.7, 5.4, 'x', [120, 112, 108]));
    arrive(span(F, .08, .26), () => seat(5.6, 5.8, 5.4, 2.6, 'z', [150, 92, 62]));
    arrive(span(F, .14, .32), planter);
    pit(span(S, .72, 1));
    arrive(span(F, .2, .38), () => seat(14.6, 10.2, 2.6, 2.7, '-x'));
    dusk(F); fire(F, performance.now() / 1000);
  };
  new ResizeObserver(() => paint(last)).observe(canvas);

  // Once the patio is finished its fire keeps burning while it is on screen
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    let on = false, prev = 0;
    const burn = now => { if (!on) return; if (last > 4.99 && now - prev > 45) { prev = now; paint(5); } requestAnimationFrame(burn); };
    new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(burn); } on = v; }).observe(canvas);
  }
  return paint;
};
