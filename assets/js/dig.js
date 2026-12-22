// Excavation page: a wooded lot is cleared, dug, drained and graded, cut away to show what ends up buried.
// window.digPainter(canvas) returns paint(T). T runs 0 to 5, one unit per step:
// clearing, foundation excavation, footings, drainage and utilities, grading.
// Units are feet: x runs along the back, z towards the viewer, y up from the original grade.
window.digPainter = canvas => {
  const g = canvas.getContext('2d');
  const W = 24, D = 16, DEEP = -6.1, FLOOR = -4.6, FROST = -2.75;
  const BX = 8.6, BZ = 4.6;                       // edges of the excavation (it runs out through the cut faces)
  const FX = 11, FZ = 6.8, FT = -3.95;            // footing: outside edges and top
  const WX = 11.6, WZ = 7.4, WT = .7, RISE = .7;  // foundation wall: outside faces, thickness, top
  const TH = .66, PH = .47, cT = Math.cos(TH), sT = Math.sin(TH), cP = Math.cos(PH), sP = Math.sin(PH);

  // Fixed randomness, so every frame draws the same stones and leaves
  let seed = 41;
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
  const EDGE = 'rgba(52,40,30,.45)', TOP = 1.06, FRONT = .95, SIDE = .78;
  const poly = (pts, fill, line, w = .03) => {
    trace(pts); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = Math.max(.5, K * w); g.lineJoin = 'round'; g.stroke(); }
  };
  // A box: only its top, front and right sides can ever be seen from here
  const box = (x, y, z, w, h, d, c, line = EDGE) => {
    const X = x + w, Y = y + h, Z = z + d;
    poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], tone(c, TOP), line);
    poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], tone(c, FRONT), line);
    poly([[X, y, z], [X, y, Z], [X, Y, Z], [X, Y, z]], tone(c, SIDE), line);
  };
  // The same for a block turned to any angle: base is a list of [x, z] corners
  const prism = (base, y, Y, c, line = EDGE) => {
    const mx = base.reduce((a, p) => a + p[0], 0) / base.length, mz = base.reduce((a, p) => a + p[1], 0) / base.length;
    base.forEach((a, i) => {
      const b = base[(i + 1) % base.length]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (nx * ((a[0] + b[0]) / 2 - mx) + nz * ((a[1] + b[1]) / 2 - mz) < 0) { nx = -nx; nz = -nz; }
      if (nx * sT + nz * cT > 0) poly([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]]], tone(c, .8 + .15 * nz), line);
    });
    poly(base.map(([a, b]) => [a, Y, b]), tone(c, TOP), line);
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
  const faded = (a, fn) => { if (a <= 0) return; g.save(); g.globalAlpha *= clamp(a); fn(); g.restore(); };
  const leave = (q, fn) => { if (q >= 1) return; if (q <= 0) return fn(); g.save(); g.globalAlpha *= 1 - q; g.translate(0, -q * q * 2.2 * K * cP); fn(); g.restore(); };

  const GRASS = [128, 152, 84], SOIL = [132, 92, 60], FILL = [146, 106, 72], GRAVEL = [178, 172, 162], CONC = [206, 200, 188];
  const YEL = [232, 172, 44], DARK = [58, 54, 52], RED = [208, 32, 42];

  // ---- Worked out once
  const tufts = Array.from({ length: 380 }, () => [rnd() * W, rnd() * D, .7 + rnd() * .6]);
  const clods = Array.from({ length: 420 }, () => [rnd() * W, rnd() * D, .05 + rnd() * .12, .74 + rnd() * .5]);
  const stones = Array.from({ length: 1500 }, () => [rnd(), rnd(), .07 + rnd() * .1, .76 + rnd() * .42]);
  const rocks = Array.from({ length: 74 }, () => [rnd(), rnd(), .1 + rnd() * .26, rnd()]);
  const leaves = Array.from({ length: 60 }, () => { const a = rnd() * 7, r = Math.sqrt(rnd()); return [Math.cos(a) * r, Math.sin(a) * r, rnd()]; });
  const lumps = Array.from({ length: 90 }, () => [rnd() * 6.2832, Math.sqrt(rnd()), rnd()]);

  // ---- Ground. dig is 0 to 3: three lifts, each cut from the far side back towards the machine
  const LIFT = FLOOR / 3;
  const bench = dig => { const n = Math.min(2, Math.floor(dig)), p = dig >= 3 ? 1 : dig - n; return { hi: n * LIFT, lo: p > 0 ? (n + 1) * LIFT : n * LIFT, xs: mix(W, BX, p) }; };
  const strata = (k, len) => {
    const s = g.createLinearGradient(0, 0, 0, DEEP); s.addColorStop(0, tone([124, 84, 54], k)); s.addColorStop(.5, tone([140, 100, 66], k)); s.addColorStop(.78, tone([112, 84, 62], k)); s.addColorStop(1, tone([94, 78, 66], k));
    g.fillStyle = s; g.fillRect(-1, DEEP - 1, len + 2, 9);
    g.strokeStyle = tone([176, 134, 92], k, .3); g.lineWidth = .06;
    for (let i = 0; i < 4; i++) { g.beginPath(); for (let u = 0; u <= len; u += .5) g.lineTo(u, -1.2 - i * 1.15 + Math.sin(u * .45 + i * 2) * .15); g.stroke(); }
    // Ledge
    g.fillStyle = tone([106, 100, 94], k); g.beginPath(); g.moveTo(-1, DEEP - 1); for (let u = -1; u <= len + 1; u += .5) g.lineTo(u, DEEP + .5 + Math.sin(u * .5 + 1) * .24 + Math.sin(u * 1.3) * .1); g.lineTo(len + 1, DEEP - 1); g.fill();
    for (const [u, v, r, t] of rocks) dot(u * len, DEEP + .9 + v * 5, r, r * .62, tone([164, 150, 132], k * (.75 + t * .35)), t * .8 - .4);
  };
  const cutFace = (pts, k, on, len) => { g.save(); trace(pts); g.closePath(); g.clip(); on(() => strata(k, len)); g.restore(); poly(pts, null, EDGE, .035); };
  const grassAt = (list, y = () => 0) => list.forEach(([x, z, s]) => {
    const [X, Y] = px(x, y(x, z), z); g.strokeStyle = s > 1 ? 'rgba(88,116,52,.7)' : 'rgba(168,188,112,.75)'; g.lineWidth = Math.max(.5, K * .035);
    g.beginPath(); g.moveTo(X - .07 * K, Y - .16 * s * K); g.lineTo(X, Y); g.lineTo(X + .08 * K, Y - .19 * s * K); g.stroke();
  });
  const clodsAt = (y, keep) => clods.forEach(([x, z, r, k]) => { if (!keep(x, z)) return; const [X, Y] = px(x, y, z); dot(X, Y, r * K, r * .55 * K, tone(SOIL, k)); });
  const BACK = 2.8; // the strip along the back that is left alone
  const ground = (clear, dig) => {
    const { hi, lo, xs } = bench(dig), edge = mix(-1, W + 1, ease(clear)), open = dig > 0;
    poly([[0, 0, 0], [W, 0, 0], [W, 0, D], [0, 0, D]], tone(GRASS, TOP));
    if (clear > 0) {
      onY(0, () => {
        g.fillStyle = tone(SOIL, 1.05); g.beginPath(); g.moveTo(0, D); g.lineTo(0, BACK);
        for (let x = 0; x <= Math.min(W, edge); x += .5) g.lineTo(x, BACK + Math.sin(x * 1.1) * .16 + Math.sin(x * 2.7) * .08); g.lineTo(clamp(edge, 0, W), D); g.fill();
      });
      clodsAt(0, (x, z) => z > BACK + .4 && x < edge - .3);
    }
    grassAt(tufts.filter(([x, z]) => z < BACK - .1 || x > edge + .1));
    if (open) {
      poly([[BX, FLOOR, BZ], [W, FLOOR, BZ], [W, 0, BZ], [BX, 0, BZ]], tone(SOIL, .7));
      poly([[BX, FLOOR, BZ], [BX, FLOOR, D], [BX, 0, D], [BX, 0, BZ]], tone(SOIL, .6));
      g.save(); g.globalAlpha = .5;
      rocks.forEach(([u, v, r, t]) => { const y = FLOOR * v, f = tone([164, 140, 112], .62 + t * .2); u > .4 ? onZ(BZ, () => dot(mix(BX, W, (u - .4) / .6), y, r * .7, r * .45, f)) : onX(BX, () => dot(mix(BZ, D, u / .4), y, r * .7, r * .45, f)); });
      g.restore();
      if (xs > BX) poly([[BX, hi, BZ], [xs, hi, BZ], [xs, hi, D], [BX, hi, D]], tone(SOIL, hi ? .98 : 1.05));
      if (xs > BX && hi) clodsAt(hi, (x, z) => x > BX + .2 && x < xs - .2 && z > BZ + .2);
      poly([[xs, lo, BZ], [xs, lo, D], [xs, hi, D], [xs, hi, BZ]], tone(SOIL, .72));
      poly([[xs, lo, BZ], [W, lo, BZ], [W, lo, D], [xs, lo, D]], tone(SOIL, .94));
      clodsAt(lo, (x, z) => x > xs + .2 && z > BZ + .2);
    }
    cutFace([[0, DEEP, D], [W, DEEP, D], [W, lo, D], [xs, lo, D], [xs, hi, D], [BX, hi, D], [BX, 0, D], [0, 0, D]], .95, fn => onZ(D, fn), W);
    cutFace([[W, DEEP, 0], [W, DEEP, D], [W, lo, D], [W, lo, open ? BZ : D], [W, 0, open ? BZ : D], [W, 0, 0]], .78, fn => onX(W, fn), D);
    const turf = (a, b) => { trace([a, b]); g.strokeStyle = tone(GRASS, .86); g.lineWidth = K * .2; g.lineCap = 'butt'; g.stroke(); };
    turf([W, -.08, 0], [W, -.08, edge > W ? BACK : D]); if (edge < W) turf([Math.max(0, edge), -.08, D], [W, -.08, D]);
  };

  const frost = p => {
    if (p <= 0) return;
    const line = (a, b) => { trace([a, b]); g.setLineDash([K * .42, K * .3]); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = Math.max(1, K * .09); g.lineCap = 'butt'; g.stroke(); g.setLineDash([]); };
    line([0, FROST, D], [BX * out(p), FROST, D]); line([W, FROST, BZ], [W, FROST, BZ * (1 - out(p))]);
    faded(span(p, .5, 1), () => flat([.55, FROST + .28, D], [.01, 0, 0], [0, -.01, 0], () => { g.fillStyle = '#fff'; g.font = '600 82px "Instrument Sans",sans-serif'; g.fillText('Frost line', 0, 0); }));
  };

  // ---- Trees and boulders
  const pine = (x, z, h) => {
    const [X, Y] = px(x, 0, z), q = K * h; dot(X + q * .06, Y, q * .2, q * .075, 'rgba(40,34,20,.25)');
    g.fillStyle = 'rgb(98,72,52)'; g.fillRect(X - q * .022, Y - q * .2, q * .044, q * .21);
    for (let i = 0; i < 5; i++) {
      const b = Y - q * (.12 + i * .165), w = q * (.225 - i * .037), t = b - q * .27;
      for (const [s, c] of [[-1, [86, 116, 70]], [1, [62, 90, 56]]]) { g.fillStyle = tone(c, .94 + i * .05); g.beginPath(); g.moveTo(X, t); g.lineTo(X + s * w, b); g.lineTo(X + s * w * .62, b - q * .012); g.lineTo(X + s * w * .4, b + q * .028); g.lineTo(X, b + q * .012); g.fill(); }
    }
  };
  const maple = (x, z, h) => {
    const [X, Y] = px(x, 0, z), q = K * h / 5; dot(X + q * .3, Y, q * 1.1, q * .4, 'rgba(40,34,20,.25)'); g.lineCap = 'round'; g.strokeStyle = 'rgb(104,78,58)';
    [[0, 0, .05, 2.4, .26], [.03, 1.6, -.7, 3.1, .14], [.04, 1.8, .8, 3.2, .14]].forEach(([a, b, c, d, w]) => { g.lineWidth = w * q; g.beginPath(); g.moveTo(X + a * q, Y - b * q); g.lineTo(X + c * q, Y - d * q); g.stroke(); });
    [[-.85, 3.3, .95], [.85, 3.5, 1], [0, 4.1, 1.15]].forEach(([u, v, s]) => {
      dot(X + u * q, Y - v * q, s * q * .92, s * q * .82, tone([112, 136, 70], .8));
      for (const [a, b, t] of leaves) dot(X + (u + a * s) * q, Y - (v - b * s * .88) * q, .2 * q, .13 * q, tone([132, 156, 78], .74 + t * .32 - b * .2), t * 3);
    });
  };
  const boulder = (x, y, z, s) => {
    const [X, Y] = px(x, y, z), q = s * K, p = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(X + a * q, Y - b * q) : g.moveTo(X + a * q, Y - b * q)); g.closePath(); g.fill(); };
    p([[-1, 0], [-.9, .5], [-.35, .92], [.4, .86], [.92, .4], [.95, 0], [.3, -.2], [-.5, -.18]], 'rgb(134,126,116)'); p([[-.9, .5], [-.35, .92], [.4, .86], [.1, .55], [-.5, .42]], 'rgb(176,168,154)'); p([[.4, .86], [.92, .4], [.95, 0], [.3, -.2], [.1, .55]], 'rgb(112,104,96)');
  };
  const woods = [[5.5, 4.6, 'p', 6.4], [12.8, 5.4, 'm', 6], [19.5, 5.2, 'p', 7], [2.6, 8, 'm', 5.4], [9, 8.2, 'p', 7], [15.8, 9.4, 'p', 6.2], [22, 9, 'm', 5.6], [5.6, 12, 'p', 6], [12, 12.6, 'm', 5.4], [18.6, 13.2, 'p', 5.6], [8.6, 14.8, 'b', .8], [22.2, 13.4, 'b', .9]];
  const wooded = P => {
    const order = woods.map((w, i) => [w, i]).sort((a, b) => (a[0][0] * sT + a[0][1] * cT) - (b[0][0] * sT + b[0][1] * cT));
    order.forEach(([[x, z, k, s]]) => leave(clamp((span(P, .06, .78) * (W + 5) - x) / 5), () => k === 'p' ? pine(x, z, s) : k === 'm' ? maple(x, z, s) : boulder(x, 0, z, s)));
  };
  const backTrees = () => { pine(11.2, 1.2, 6.2); maple(14.6, 1.3, 5.2); pine(18, 1.1, 7); pine(20.4, 1.5, 5.6); maple(22.9, 1.3, 5); };

  // ---- Spoil heap
  const heap = s => {
    if (s <= .02) return;
    const cx = 3.4, cz = 2.9, r = 2.75 * Math.cbrt(s), h = 2.1 * Math.cbrt(s), [X, Y] = px(cx, 0, cz), [, T] = px(cx, h, cz), R = r * K;
    dot(X + R * .12, Y + R * .04, R * 1.1, R * .5, 'rgba(50,34,22,.25)');
    const l = g.createLinearGradient(X - R, 0, X + R, 0); l.addColorStop(0, tone(FILL, 1.08)); l.addColorStop(1, tone(FILL, .66));
    g.fillStyle = l; g.beginPath(); g.moveTo(X - R, Y); g.bezierCurveTo(X - R * .6, mix(Y, T, .55), X - R * .3, T, X, T); g.bezierCurveTo(X + R * .3, T, X + R * .62, mix(Y, T, .5), X + R, Y); g.ellipse(X, Y, R, R * .45, 0, 0, Math.PI); g.fill();
    lumps.forEach(([a, q, t]) => { const u = Math.cos(a) * q, v = Math.sin(a) * q; dot(X + u * R * .92, mix(Y, T, .85 * (1 - q)) + v * R * .4, R * (.03 + t * .04), R * (.02 + t * .025), tone(FILL, .72 + t * .5 - u * .1)); });
  };

  // ---- The excavator. a is the swing (0 looks towards the hole), tip is the bucket pin as [reach, height], curl its angle
  const machine = (mx, mz, a, tip, curl, load) => {
    const ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [mx + u * ca + v * sa, mz - u * sa + v * ca], slab = (u, v, w, d) => [at(u, v), at(u + w, v), at(u + w, v + d), at(u, v + d)];
    { const [X, Y] = px(mx + .4, 0, mz + .2); dot(X, Y, 3.4 * K, 1.6 * K, 'rgba(40,28,18,.22)'); }
    for (const z of [mz - 1.9, mz + .9]) {
      box(mx - 2.7, .02, z, 5.4, .95, 1, DARK);
      onZ(z + 1, () => { for (let i = 0; i < 6; i++) { dot(mx - 2.2 + i * .88, .46, .3, .3, 'rgb(98,92,88)'); dot(mx - 2.2 + i * .88, .46, .12, .12, 'rgb(44,40,38)'); } });
      onY(.98, () => { for (let i = 0; i < 12; i++) rect(mx - 2.6 + i * .45, z, .08, 1, 'rgba(0,0,0,.35)'); });
    }
    prism([[mx - 1, mz - 1], [mx + 1, mz - 1], [mx + 1, mz + 1], [mx - 1, mz + 1]], .7, 1.2, DARK);
    const arm = () => {
      const L1 = 4.7, L2 = 3.5, b = [.9, 2]; let dx = tip[0] - b[0], dy = tip[1] - b[1], d = Math.hypot(dx, dy); const m = clamp(d, 2, L1 + L2 - .15); dx *= m / d; dy *= m / d; d = m;
      const e = Math.atan2(dy, dx) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), el = [b[0] + Math.cos(e) * L1, b[1] + Math.sin(e) * L1], end = [b[0] + dx, b[1] + dy];
      const mid = [mix(b[0], el[0], .5) - Math.sin(e) * .62, mix(b[1], el[1], .5) + Math.cos(e) * .62], s = Math.atan2(end[1] - el[1], end[0] - el[0]), up = [el[0] - Math.cos(s) * .85, el[1] - Math.sin(s) * .85];
      for (const [v, k] of [[-.2, .62], [.22, 1]]) {
        const [ox, oz] = at(0, v);
        flat([ox, 0, oz], [ca, 0, -sa], [0, 1, 0], () => {
          g.lineCap = g.lineJoin = 'round';
          const bar = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
          // Bucket
          g.save(); g.translate(...end); g.rotate(curl);
          if (load > 0 && k === 1) { g.fillStyle = tone(FILL, .92); g.beginPath(); g.ellipse(.72, -.42, .78 * load, .42 * load, .2, 0, 7); g.fill(); }
          g.fillStyle = tone(DARK, k * 1.12); g.beginPath(); g.moveTo(-.22, .16); g.lineTo(.3, .2); g.quadraticCurveTo(-.1, -1.1, .85, -1.32); g.lineTo(1.55, -1.02); g.lineTo(1.42, -.86); g.quadraticCurveTo(1.1, -.2, .3, .2); g.quadraticCurveTo(-.7, -.5, -.22, .16); g.fill();
          g.beginPath(); g.moveTo(.3, .2); g.quadraticCurveTo(-.75, -.75, .7, -1.36); g.lineTo(1.6, -1.06); g.lineTo(1.2, -.5); g.closePath(); g.fill();
          g.restore();
          const body = tone(YEL, k * .95), rod = tone([210, 208, 204], k);
          bar([up, el, end], .46, 'rgba(60,40,16,.5)'); bar([up, el, end], .4, body);
          bar([b, mid, el], .66, 'rgba(60,40,16,.5)'); bar([b, mid, el], .58, body);
          bar([[b[0] + .5, b[1] - .5], mid], .22, tone(DARK, k)); bar([[mix(b[0] + .5, mid[0], .5), mix(b[1] - .5, mid[1], .5)], mid], .13, rod);
          bar([mid, up], .22, tone(DARK, k)); bar([[mix(mid[0], up[0], .5), mix(mid[1], up[1], .5)], up], .13, rod);
          for (const p of [b, el, end]) dot(...p, .15, .15, 'rgb(44,40,38)');
        });
      }
    };
    const body = () => {
      prism(slab(-2.5, -1.5, 3.9, 3), 1.2, 1.55, tint(YEL, .8)); prism(slab(-2.5, -1.5, 2, 3), 1.55, 2.95, YEL); prism(slab(-2.62, -1.4, .5, 2.8), 1.3, 2.6, DARK);
    };
    const cab = () => { prism(slab(-.35, .3, 1.65, 1.2), 1.55, 2.2, YEL); prism(slab(-.3, .35, 1.55, 1.1), 2.2, 3.55, [104, 126, 136]); prism(slab(-.42, .23, 1.8, 1.34), 3.55, 3.75, tint(YEL, .95)); };
    if (ca * sT - sa * cT < 0) { arm(); body(); cab(); } else { body(); if (sa > .3) { cab(); arm(); } else { arm(); cab(); } }
  };
  const tint = (c, k) => c.map(v => v * k);

  // One pass of the bucket: dig, lift, swing to the heap, tip, swing back
  const pass = (q, xs, lo, mx) => {
    const HEAP = 1.72, reach = clamp(xs - mx, 5.6, 8), a = HEAP * (ease(span(q, .42, .6)) - ease(span(q, .78, 1)));
    const dig = ease(span(q, 0, .3)), lift = ease(span(q, .3, .46)), drop = ease(span(q, .8, 1)), tipOut = ease(span(q, .6, .7)), back = ease(span(q, .78, .95));
    return { a, tip: [mix(mix(reach, reach - 1.6, dig), 6.6, lift) + (reach - 6.6) * drop, mix(mix(lo + 1.5, lo + 1.2, dig), 4.6, lift) + (lo + 1.5 - 4.6) * drop], curl: mix(-1.15, .1, ease(span(q, .1, .42))) - 1.7 * tipOut + .45 * back, load: span(q, .15, .32) * (1 - span(q, .62, .72)) };
  };

  // ---- Concrete, drain, stone and fill
  const speck = (x, y, w, h, n, c, k = 1) => { for (let i = 0; i < n; i++) { const [u, v, r, t] = stones[(i * 7 + (x * 31 + y * 17 + 900 | 0)) % stones.length]; dot(x + r + u * (w - 2 * r), y + r * .8 + v * (h - 1.6 * r), r, r * .8, tone(c, t * k)); } };
  const pad = p => { if (p > 0) faded(p, () => { poly([[BX, FLOOR + .01, BZ], [W, FLOOR + .01, BZ], [W, FLOOR + .01, D], [BX, FLOOR + .01, D]], tone(GRAVEL, .98)); onY(FLOOR + .01, () => speck(BX, BZ, W - BX, D - BZ, 700, GRAVEL)); }); };
  const footing = p => {
    if (p <= 0) return;
    const h = (FT - FLOOR) * ease(p);
    faded(p * 3, () => { box(FX, FLOOR, FZ, W - FX, h, 1.9, CONC); box(FX, FLOOR, FZ + 1.9, 1.9, h, D - FZ - 1.9, CONC); });
  };
  const walls = p => {
    if (p <= 0) return;
    const h = (RISE - FT) * ease(p), lines = (a, b, on) => on(() => { for (let u = a + 2; u < b - .3; u += 2) rect(u, FT, .04, h, 'rgba(70,62,52,.2)'); for (let u = a + 1; u < b; u += 2) for (const v of [.8, 2.2, 3.6]) if (v < h - .2) dot(u, FT + v, .06, .06, 'rgba(70,62,52,.4)'); });
    box(WX, FT, WZ, W - WX, h, WT, CONC); lines(WX + WT, W, fn => onZ(WZ + WT, fn));
    box(WX, FT, WZ, WT, h, D - WZ, CONC); lines(WZ + WT, D, fn => onX(WX + WT, fn));
  };
  const slab = p => {
    if (p <= 0) return;
    const x = WX + WT, z = WZ + WT, y = FT + .3;
    faded(p * 2, () => {
      const X = 12.9; onZ(D, () => { rect(X, FLOOR, W - X, FT - FLOOR, tone(GRAVEL, .92)); speck(X, FLOOR, W - X, FT - FLOOR, 110, GRAVEL, .92); }); onX(W, () => { rect(FZ + 1.9, FLOOR, D - FZ - 1.9, FT - FLOOR, tone(GRAVEL, .76)); speck(FZ + 1.9, FLOOR, D - FZ - 1.9, FT - FLOOR, 70, GRAVEL, .76); });
      box(x, FT, z, W - x, y - FT, D - z, [216, 211, 201]);
    });
  };
  const PX = 9.8, PZ = 5.75, PY = FLOOR + .32, ST = -3;
  const drain = p => {
    if (p <= 0) return;
    const pts = [[PX, PY, D], [PX, PY, PZ], [W, PY, PZ]], a = D - PZ, len = (a + W - PX) * ease(p), run = len < a ? [pts[0], [PX, PY, D - len]] : [pts[0], pts[1], [PX + len - a, PY, PZ]];
    g.lineCap = 'butt'; g.lineJoin = 'round'; trace(run); g.strokeStyle = 'rgba(40,30,24,.45)'; g.lineWidth = K * .56; g.stroke(); trace(run); g.strokeStyle = 'rgb(238,238,232)'; g.lineWidth = K * .46; g.stroke();
    for (let s = .4; s < len; s += .75) { const [X, Y] = s < a ? px(PX, PY + .1, D - s) : px(PX + s - a, PY + .1, PZ); dot(X, Y, K * .055, K * .04, 'rgb(90,90,88)'); }
  };
  const pipeEnds = () => { const e = (u, v) => { dot(u, v, .29, .29, 'rgb(240,240,234)'); dot(u, v, .19, .19, 'rgb(52,72,92)'); }; onZ(D, () => e(PX, PY)); onX(W, () => e(PZ, PY)); };
  // Material in the space between the bank and the wall, from y0 up to y1, with its cut ends
  const infill = (y0, y1, c, dots) => {
    if (y1 - y0 < .02) return;
    poly([[BX, y1, BZ], [W, y1, BZ], [W, y1, WZ], [WX, y1, WZ], [WX, y1, D], [BX, y1, D]], tone(c, 1.03));
    if (dots) onY(y1, () => { speck(BX, WZ, WX - BX, D - WZ, 170, c); speck(BX, BZ, W - BX, WZ - BZ, 250, c); }); else clodsAt(y1, (x, z) => x > BX + .15 && z > BZ + .15 && (x < WX - .2 || z < WZ - .2));
    const end = (a, b, f, k) => { const lo = Math.max(y0, FT); if (y0 < FT) { rect(a, y0, f - a, Math.min(y1, FT) - y0, tone(c, k)); if (dots) speck(a, y0, f - a, Math.min(y1, FT) - y0, 40, c, k); } if (y1 > lo) { rect(a, lo, b - a, y1 - lo, tone(c, k)); if (dots) speck(a, lo, b - a, y1 - lo, 70, c, k); else for (let i = 0; i < 26; i++) { const [u, v, r, t] = stones[i + 40]; if (v * 2.7 < y1 - lo - .1) dot(mix(a + .1, b - .1, u), lo + .06 + v * 2.7, r * .7, r * .5, tone(c, k * t)); } } };
    onZ(D, () => end(BX, WX, FX, .93)); onX(W, () => end(BZ, WZ, FZ, .77));
  };
  const proofing = p => { if (p > 0) { const h = (-.1 - FT) * ease(p); onZ(D, () => rect(WX - .12, FT, .14, h, 'rgb(34,32,32)')); onX(W, () => rect(WZ - .12, FT, .14, h, 'rgb(24,22,22)')); } };
  // Water, sewer and conduit, seen in the cut face, entering through the wall below the frost
  const service = p => {
    if (p <= 0) return;
    const x = (WX + .3) * ease(p);
    onZ(D, () => {
      rect(0, -3.84, Math.min(x, BX), .72, tone([206, 178, 130], .95));
      for (const [y, h, c] of [[-3.74, .2, [168, 170, 168]], [-3.46, .13, [58, 112, 176]], [-3.27, .11, [206, 54, 44]]]) { rect(0, y, x, h, tone(c)); rect(0, y + h * .6, x, h * .25, 'rgba(255,255,255,.35)'); }
    });
  };

  // ---- Grading: soil brought up against the wall and sloped away from it
  const PITCH = .42, GX = 3.6, GZ = 1.9;
  const slope = (x, z) => PITCH * Math.max(0, Math.min(1, Math.max(0, Math.min((x - GX) / (WX - GX), (z - GZ) / (WZ - GZ)))));
  const grade = (h, green) => {
    if (h <= 0) return;
    const y = PITCH * h, c = blend(FILL, GRASS, green);
    poly([[GX, 0, GZ], [WX, y, WZ], [W, y, WZ], [W, 0, GZ]], tone(c, 1.025));
    poly([[0, 0, D], [GX, 0, D], [WX, y, D], [WX, y, WZ], [GX, 0, GZ], [0, 0, GZ]], tone(c, 1.055));
    poly([[GX, 0, D], [WX, y, D], [WX, -.02, D]], tone(FILL, .93)); poly([[W, 0, GZ], [W, y, WZ], [W, -.02, WZ]], tone(FILL, .77));
    faded(green, () => {
      grassAt(tufts.filter(([x, z]) => z > GZ && (x < WX - .2 || z < WZ - .2)), (x, z) => slope(x, z) * h);
      g.lineCap = 'butt'; g.strokeStyle = tone(GRASS, .86); g.lineWidth = K * .2;
      trace([[0, -.08, D], [GX, -.08, D], [WX, y - .08, D]]); g.stroke(); trace([[W, -.08, 0], [W, -.08, GZ], [W, y - .08, WZ]]); g.stroke();
    });
  };
  const drive = p => { if (p > 0) faded(p, () => { const a = 8.6, b = 14, y = .03; poly([[0, y, a], [7.6, y + .2, a], [7.6, y + .2, b], [0, y, b]], tone(GRAVEL, 1.03), 'rgba(90,80,68,.4)'); flat([0, y, 0], [1, .026, 0], [0, 0, 1], () => speck(0, a, 7.6, b - a, 260, GRAVEL)); }); };
  const runoff = p => [[[11, 14.9], [4, 15.2]], [[13.5, 6.9], [12.2, 2.6]], [[19.5, 6.9], [18.2, 2.6]]].forEach(([a, b], i) => {
    const q = ease(part(p, i, 3, .6)); if (q <= .04) return;
    const at = u => { const x = mix(a[0], b[0], u), z = mix(a[1], b[1], u) + Math.sin(u * 6) * .18; return [x, slope(x, z) + .08, z]; }, pts = []; for (let u = 0; u <= q; u += .04) pts.push(at(u)); if (pts.length < 2) return;
    const e = px(...pts[pts.length - 1]), f = px(...pts[pts.length - 2]), r = Math.atan2(e[1] - f[1], e[0] - f[0]); g.lineCap = g.lineJoin = 'round';
    for (const [w, c] of [[.34, 'rgba(255,255,255,.6)'], [.17, 'rgb(52,112,176)']]) { g.strokeStyle = c; g.lineWidth = K * w; trace(pts); g.stroke(); g.beginPath(); g.moveTo(e[0] - Math.cos(r - .6) * K * .7, e[1] - Math.sin(r - .6) * K * .7); g.lineTo(...e); g.lineTo(e[0] - Math.cos(r + .6) * K * .7, e[1] - Math.sin(r + .6) * K * .7); g.stroke(); }
  });
  // What comes next: the house frame, only sketched in
  const sketch = p => {
    if (p <= 0) return;
    const y0 = RISE, h = 7.4, X = WX + .35, Z = WZ + .35, y1 = y0 + h * ease(p), l = (a, b, w = .07) => { trace([a, b]); g.lineWidth = Math.max(.8, K * w); g.stroke(); };
    g.save(); g.globalAlpha = .5 * clamp(p * 2); g.strokeStyle = 'rgb(140,92,58)'; g.lineCap = 'round';
    for (let x = X; x <= W; x += 1.9) l([x, y0, Z], [x, y1, Z]); for (let z = Z + 1.9; z <= D; z += 1.9) l([X, y0, z], [X, y1, z]);
    for (const y of [y0 + .06, y1]) { l([X, y, Z], [W, y, Z], .1); l([X, y, Z], [X, y, D], .1); }
    g.restore();
  };

  // ---- Fit to the canvas and paint
  let last = 0;
  const view = { l: -10.1, r: 19.3, t: -4.1, b: 17.95 };
  canvas.style.aspectRatio = `${view.r - view.l}/${view.b - view.t}`;
  const paint = at => {
    last = at;
    const w = canvas.clientWidth, r = Math.min(2, devicePixelRatio || 1); if (!w) return;
    const cw = Math.round(w * r), ch = Math.round(cw * (view.b - view.t) / (view.r - view.l));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    K = cw / (view.r - view.l); OX = -view.l * K; OY = -view.t * K;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cw, ch);
    const P = i => clamp((at - i) / .999), C = P(0), E = P(1), F = P(2), N = P(3), R = P(4);
    // Each lift is cut in the first part of its pass, while the bucket is in the ground
    const n = Math.min(2, Math.floor(E * 3)), q = E >= 1 ? 1 : E * 3 - n, dig = E <= 0 ? 0 : n + ease(span(q, 0, .5)), spoil = (E <= 0 ? 0 : (n + span(q, .6, .78)) / 3) * (1 - ease(span(R, .02, .42)));
    ground(span(C, .15, .85), dig);
    backTrees();
    frost(span(E, .72, 1));
    pad(span(F, 0, .22)); footing(span(F, .18, .48));
    drain(span(N, .02, .36)); infill(FLOOR, mix(FLOOR, ST, ease(span(N, .34, .62))), GRAVEL, true); if (N > .36) pipeEnds();
    infill(ST, mix(ST, 0, ease(span(R, .02, .42))), FILL, false); service(span(N, .5, .84));
    grade(ease(span(R, .36, .56)), ease(span(R, .52, .76))); drive(span(R, .58, .74));
    heap(spoil);
    const go = ease(span(C, .62, 1)), mx = mix(-1.6, 4.4, go) - .7 * ease(span(R, 0, .3)), rest = { a: 0, tip: [5.2, 1.4], curl: -.35, load: 0 };
    if (go > 0) faded(go * 1.6, () => {
      let m = rest;
      if (E > 0 && E < 1) { const b = bench(n + ease(span(q, 0, .5))); m = pass(q, b.xs, (n + 1) * LIFT, mx); const s = n === 0 ? 1 - ease(span(q, 0, .08)) : n === 2 ? ease(span(q, .82, 1)) : 0; m = { a: m.a, load: m.load, curl: mix(m.curl, rest.curl, s), tip: m.tip.map((v, i) => mix(v, rest.tip[i], s)) }; }
      machine(mx, 11, m.a, m.tip, m.curl, m.load);
    });
    walls(span(F, .48, .92)); proofing(span(N, 0, .2)); slab(span(N, .74, .96));
    wooded(C); runoff(span(R, .72, .95)); sketch(span(R, .74, 1));
  };
  new ResizeObserver(() => paint(last)).observe(canvas);
  return paint;
};
