// Roofing page: a cutaway roof that goes together layer by layer.
// window.roofPainter(canvas) returns paint(T). T runs 0 to 5, one unit per layer:
// framing, deck, underlayment, flashing, shingles. Units in the model are feet.
window.roofPainter = canvas => {
  const g = canvas.getContext('2d');
  const LEN = 18, RUN = 10.2, L = RUN / .8, WALL = 3.2, EAVE = -.26; // 9-in-12 pitch: a 3-4-5 triangle
  const CH = { x0: 2.6, x1: 5.1, z0: 2.1, z1: 4.2, top: 9.7 };       // chimney
  const TH = .56, PH = .45, cT = Math.cos(TH), sT = Math.sin(TH), cP = Math.cos(PH), sP = Math.sin(PH);
  const CAM = [sT * cP, sP, cT * cP], SUN = [-.38, .78, .5];

  // Fixed randomness, so every frame draws the same boards, stones and shingles
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out = v => 1 - Math.pow(1 - clamp(v), 3);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

  // Straight-on projection: parallel lines stay parallel, like a drawing
  let K = 1, OX = 0, OY = 0;
  const px = p => [(p[0] * cT - p[2] * sT) * K + OX, (p[0] * sT * sP - p[1] * cP + p[2] * cT * sP) * K + OY];
  const UP = [0, .6, -.8], OUT = [0, .8, .6];
  const slope = (x, s, h = 0) => [x, EAVE + .6 * s + .8 * h, RUN - .8 * s + .6 * h];

  const tone = (c, k) => `rgb(${c.map(v => Math.round(clamp(v * k, 0, 255))).join()})`;
  const poly = (pts, fill, line) => {
    g.beginPath();
    pts.forEach((p, i) => { const q = px(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = Math.max(.5, K * .035); g.lineJoin = 'round'; g.stroke(); }
  };
  // A solid block from a corner and three edges: only the faces towards the viewer are drawn
  const block = (o, a, b, c, col, line = 'rgba(70,42,20,.55)') => {
    for (const [n, u, v] of [[a, b, c], [b, c, a], [c, a, b]]) {
      const len = Math.hypot(...n), f = dot(n, CAM) > 0, q = f ? add(o, n) : o;
      const lit = dot(n, SUN) / len * (f ? 1 : -1);
      poly([q, add(q, u), add(add(q, u), v), add(q, v)], tone(col, .74 + .36 * lit), line);
    }
  };
  const onSlope = (x, s, h, w, l, t, col, line) =>
    block(slope(x, s, h), [w, 0, 0], UP.map(v => v * l), OUT.map(v => v * t), col, line);

  // Draw flat on a surface: o is the origin, u and v its two directions, both in feet
  const flat = (o, u, v, fn) => {
    const a = px(o), b = px(add(o, u)), c = px(add(o, v));
    g.save();
    g.transform(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]);
    fn(); g.restore();
  };
  const roof = (h, fn) => flat(slope(0, 0, h), [1, 0, 0], UP, fn);
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // Speckle for grain and mineral granules
  const grain = document.createElement('canvas'); grain.width = grain.height = 128;
  {
    const c = grain.getContext('2d'), im = c.createImageData(128, 128);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = rnd(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v > .5 ? 255 : 0; im.data[i + 3] = Math.abs(v - .5) * 90;
    }
    c.putImageData(im, 0, 0);
  }
  const speckle = (x, y, w, h, sx = .03, sy = .03, a = 1) => {
    g.save(); g.globalAlpha *= a; g.beginPath(); g.rect(x, y, w, h); g.clip(); g.scale(sx, sy);
    g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(x / sx, y / sy, w / sx, h / sy); g.restore();
  };

  // ---- Parts, worked out once
  const PINE = [226, 188, 140], PLY = [213, 170, 116], METAL = [196, 203, 207], STONE = [150, 138, 126];
  const T = .26, D = .78, BAY = 1.483;
  const bays = Array.from({ length: 13 }, (_, i) => i * BAY);
  const sheets = [];
  [[0, [8, 15.6]], [1, [4, 12, 14.5]], [2, [8, 13.4]]].forEach(([r, cuts]) => {
    let x = 0; for (const c of cuts) { sheets.push({ x, s: r * L / 3, w: c - x, k: .95 + rnd() * .1 }); x = c; }
  });
  const felt = [[2.9, 3.6, 11.6], [6.2, 3.6, 11.1], [9.5, L - 9.5, 10.6]];
  const EXPO = .6, shingles = [];
  for (let c = 0; c * EXPO < L - .3; c++) {
    const end = 9.7 - c * .125 + (c % 2 ? .28 : -.28);
    for (let x = -.12; x < end;) {
      const w = Math.min(end - x, .55 + rnd() * .75);
      if (w < .2) break;
      const v = .74 + rnd() * .52, warm = rnd() * 9;
      shingles.push({ x, s: c * EXPO, w, c, col: [76 * v + warm, 69 * v + warm * .5, 64 * v] }); x += w;
    }
  }
  const stones = (w, h) => {
    const list = [];
    for (let y = 0; y < h; y += .42) for (let x = -rnd() * .6; x < w;) {
      const l = .5 + rnd() * .7, v = .72 + rnd() * .5, t = rnd();
      list.push([x, y, l, tone([150 + t * 22, 139 + t * 8, 128 - t * 8], v)]); x += l;
    }
    return list;
  };
  const faceF = stones(CH.x1 - CH.x0, 14), faceR = stones(CH.z1 - CH.z0, 14);

  const chimney = low => {
    const yF = low ? -WALL : slope(0, (RUN - CH.z1) / .8)[1], yB = low ? -WALL : slope(0, (RUN - CH.z0) / .8)[1];
    const face = (pts, o, u, list, w, dark) => {
      g.save(); g.beginPath();
      pts.forEach((p, i) => { const q = px(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
      g.closePath(); g.clip();
      poly(pts, tone([92, 82, 74], dark));
      flat(o, u, [0, 1, 0], () => {
        for (const [x, y, l, c] of list) rect(x + .03, y + .03, l - .06, .36, c);
        speckle(0, 0, w, 14, .03, .03, .5);
        if (dark < 1) rect(0, 0, w, 14, `rgba(30,20,14,${1 - dark})`);
      });
      g.restore(); poly(pts, null, 'rgba(40,28,20,.7)');
    };
    face([[CH.x0, yF, CH.z1], [CH.x1, yF, CH.z1], [CH.x1, CH.top, CH.z1], [CH.x0, CH.top, CH.z1]],
      [CH.x0, -WALL, CH.z1], [1, 0, 0], faceF, CH.x1 - CH.x0, 1);
    face([[CH.x1, yF, CH.z1], [CH.x1, yB, CH.z0], [CH.x1, CH.top, CH.z0], [CH.x1, CH.top, CH.z1]],
      [CH.x1, -WALL, CH.z1], [0, 0, -1], faceR, CH.z1 - CH.z0, .72);
    if (low) return;
    block([CH.x0 - .2, CH.top, CH.z0 - .2], [CH.x1 - CH.x0 + .4, 0, 0], [0, .3, 0], [0, 0, CH.z1 - CH.z0 + .4], [190, 180, 168], 'rgba(40,28,20,.7)');
    block([CH.x0 + .7, CH.top + .3, CH.z0 + .6], [1, 0, 0], [0, .55, 0], [0, 0, .9], [165, 92, 66], 'rgba(40,28,20,.6)');
  };

  // Run fn with a part on its way down: p is 0 (not there yet) to 1 (in place)
  const landing = (p, fn) => { if (p <= 0) return; g.save(); g.globalAlpha *= clamp(p * 2.4); fn((1 - out(p)) * 2.2); g.restore(); };
  const part = (P, i, n, span = .3) => clamp((P - i / Math.max(1, n - 1) * (1 - span)) / span);

  const frame = P => {
    const n = bays.length;
    // Floor, then everything behind the front slope, back to front
    block([-.1, -WALL - .45, -9.1], [LEN + .2, 0, 0], [0, .45, 0], [0, 0, 18.2], [205, 192, 172], 'rgba(70,42,20,.4)');
    const plate = (z, y) => block([0, y, z], [LEN, 0, 0], [0, .22, 0], [0, 0, .4], PINE);
    const stud = (x, z, h = WALL - .66, w = T, d = .4) => block([x, -WALL + .22, z], [w, 0, 0], [0, h, 0], [0, 0, d], PINE);
    plate(-9, -WALL); bays.forEach(x => stud(x, -9)); plate(-9, -.44); plate(-9, -.22);
    chimney(true);
    bays.forEach((x, i) => landing(part(P, i, n, .4), up => {
      block([x + T, .0 + up, -9], [T * .8, 0, 0], [0, .5, 0], [0, 0, 18], PINE.map(v => v * .94));
      block([x, EAVE - .8 * D + up, -RUN - -.6 * D * 0], [T, 0, 0], [0, .6 * L, .8 * L], [0, .8 * D, -.6 * D], PINE.map(v => v * .86));
    }));
    landing(part(P, 0, 1, .35), up => block([-.1, EAVE + .6 * L - 1 + up, -.12], [LEN + .2, 0, 0], [0, .95, 0], [0, 0, .24], PINE));
    // Gable end and front wall
    for (let z = -9; z < 8.9; z += 1.8) block([LEN - .4, -WALL + .22, z], [.4, 0, 0], [0, WALL - .66, 0], [0, 0, T], PINE);
    block([LEN - .4, -WALL, -9], [.4, 0, 0], [0, .22, 0], [0, 0, 18.4], PINE);
    block([LEN - .4, -.44, -9], [.4, 0, 0], [0, .44, 0], [0, 0, 18.4], PINE);
    for (let z = -7.2; z < 8.9; z += 1.8) {
      const h = (RUN - Math.abs(z)) * .75 + EAVE - D / .8 - .1;
      if (h > .4) landing(part(P, 11, 13, .4), up => block([LEN - .4, up * .5, z], [.4, 0, 0], [0, h, 0], [0, 0, T], PINE));
    }
    plate(8.99, -WALL); bays.forEach(x => stud(x, 8.99)); plate(8.99, -.44); plate(8.99, -.22);
    bays.forEach((x, i) => landing(part(P, i, n, .4), up => onSlope(x, 0, -D + up, T, L, D, PINE)));
    landing(part(P, 12, 13, .3), up => onSlope(-.05, -.16, -D + up, LEN + .15, .16, D, [236, 226, 208]));
  };

  const deck = P => sheets.forEach((b, i) => landing(part(P, i, sheets.length, .32), up => {
    if (up > .02) roof(0, () => rect(b.x, b.s, b.w, L / 3, `rgba(40,24,12,${.22 * (1 - up / 2.2)})`));
    onSlope(b.x, b.s, up, b.w, L / 3, .13, PLY.map(v => v * b.k));
    roof(.13 + up, () => {
      speckle(b.x, b.s, b.w, L / 3, .09, .012, .75);
      g.fillStyle = 'rgba(80,48,24,.55)';
      for (const x of bays) if (x + .13 > b.x && x + .13 < b.x + b.w) for (let s = .35; s < L / 3; s += .85) g.fillRect(x + .1, b.s + s, .07, .07);
    });
  }));

  // Sheet goods roll out from left to right, with the roll still on the end
  const unroll = (P, s, l, end, h, col, sheen) => {
    if (P <= 0) return;
    const e = P * P * (3 - 2 * P), w = end * e;
    roof(h, () => {
      rect(w, s, .28, l, 'rgba(40,24,12,.2)');
      rect(0, s, w, l, tone(col, 1));
      speckle(0, s, w, l, .025, .025, .4);
      g.fillStyle = sheen; for (let y = .45; y < l; y += .8) g.fillRect(0, s + y, w, .045);
      rect(0, s, w, .06, 'rgba(30,20,14,.35)'); rect(w - .05, s, .05, l, 'rgba(30,20,14,.4)');
    });
    if (P < 1) {
      const r = .42 - .2 * e, a = px(slope(w, s, h + r)), b = px(slope(w, s + l, h + r));
      const nx = -(b[1] - a[1]), ny = b[0] - a[0], m = Math.hypot(nx, ny), R = r * K;
      const sh = g.createLinearGradient(a[0] + nx / m * R, a[1] + ny / m * R, a[0] - nx / m * R, a[1] - ny / m * R);
      sh.addColorStop(0, tone(col, .55)); sh.addColorStop(.6, tone(col, 1.2)); sh.addColorStop(1, tone(col, .75));
      g.strokeStyle = sh; g.lineWidth = 2 * R; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
      g.fillStyle = tone(col, .6); g.beginPath(); g.ellipse(a[0], a[1], R, R * .55, Math.atan2(ny, nx), 0, 7); g.fill();
    }
  };
  const wrap = P => {
    unroll(clamp(P / .4), 0, 3.2, 13, .15, [66, 72, 78], 'rgba(255,255,255,.1)');
    felt.forEach(([s, l, end], i) => unroll(clamp((P - .3 - i * .17) / .34), s, l, end, .17, [222, 215, 202], 'rgba(150,120,84,.35)'));
  };

  const metalLine = 'rgba(60,66,70,.65)';
  const edges = P => {
    const a = out(P / .4), b = out((P - .2) / .4);
    if (a > 0) onSlope(-.14, -.2, .15, 14.4 * a, .55, .05, METAL, metalLine);
    if (a > 0) block(slope(-.14, -.2, -.3), [14.4 * a, 0, 0], OUT.map(v => v * .5), UP.map(v => v * .05), METAL, metalLine);
    if (b > 0) onSlope(-.14, -.2, .19, .5, (L + .2) * b, .05, METAL, metalLine);
    // Metal tucked under the shingles beside the chimney
    if (P > .5) landing(clamp((P - .5) / .2), up => onSlope(CH.x1, (RUN - CH.z1) / .8 - .5, .2 + up * .3, .55, 3.2, .03, METAL, metalLine));
  };
  // The parts that turn up the chimney, and the apron lapped over the shingles below it
  const flashing = P => {
    const n = 6, s0 = (RUN - CH.z1) / .8, dz = (CH.z1 - CH.z0) / n;
    for (let i = 0; i < n; i++) {
      const q = part(clamp((P - .55) / .45), i, n, .4); if (q <= 0) continue;
      const z = CH.z1 - i * dz, y = slope(0, (RUN - z) / .8)[1] + .1, o = CH.x1 + .03 + (1 - out(q)) * 1.4;
      g.save(); g.globalAlpha = clamp(q * 2);
      poly([[o, y, z], [o, y + .75 * dz, z - dz], [o, y + .75 * dz + .5, z - dz], [o, y + .75 * dz + .5, z]], tone(METAL, .82), metalLine);
      g.restore();
    }
    const q = clamp((P - .45) / .3);
    landing(q, up => {
      onSlope(CH.x0 - .15, s0 - .75, .24 + up * .4, CH.x1 - CH.x0 + .5, .8, .05, METAL, metalLine);
      const y = slope(0, s0)[1] + .15 + up * .4;
      poly([[CH.x0, y, CH.z1 + .04], [CH.x1 + .03, y, CH.z1 + .04], [CH.x1 + .03, y + .5, CH.z1 + .04], [CH.x0, y + .5, CH.z1 + .04]], tone(METAL, 1.05), metalLine);
    });
  };

  const cover = P => {
    const Q = clamp(P / .84), n = shingles.length;
    shingles.forEach((b, i) => {
      const p = part(Q, i, n, .07); if (p <= 0) return;
      const h = .2 + (1 - out(p)) * 1.1;
      g.globalAlpha = clamp(p * 2.5);
      roof(h, () => {
        rect(b.x, b.s - .1, b.w, .12, 'rgba(12,8,6,.5)');            // shadow on the course below
        rect(b.x, b.s, b.w, EXPO + .12, tone(b.col, 1));
        rect(b.x, b.s, b.w, .05, tone(b.col, 1.55));                  // lit bottom edge
        rect(b.x + b.w - .035, b.s, .035, EXPO, 'rgba(12,8,6,.55)');  // joint
      });
    });
    g.globalAlpha = 1;
    const rows = Math.floor(Q * (L / EXPO));
    if (rows > 0) roof(.21, () => { for (let c = 0; c < rows; c++) speckle(-.12, c * EXPO, 9.55 - c * .125 + (c % 2 ? .28 : -.28), EXPO, .022, .022, .8); });
    // Vented ridge cap
    const caps = 9;
    for (let i = 0; i < caps; i++) landing(part(clamp((P - .8) / .2), i, caps, .4), up => {
      const x = -.12 + i * .82;
      onSlope(x, L - .8, .22 + up * .5, .84, .85, .1, [44, 39, 36], 'rgba(10,6,4,.6)');
      onSlope(x, L - .7, .34 + up * .5, .86, .8, .12, [92 - (i % 3) * 7, 83 - (i % 3) * 7, 77 - (i % 3) * 6], 'rgba(10,6,4,.7)');
    });
  };

  // ---- Fit the model to the canvas
  let last = 0;
  const box = { l: -5.75, r: 20.9, t: -9.6, b: 11.1 };
  canvas.style.aspectRatio = `${box.r - box.l}/${box.b - box.t}`;
  const paint = at => {
    last = at;
    const w = canvas.clientWidth, r = Math.min(2, devicePixelRatio || 1); if (!w) return;
    const W = Math.round(w * r), H = Math.round(W * (box.b - box.t) / (box.r - box.l));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    K = W / (box.r - box.l); OX = -box.l * K; OY = -box.t * K;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    const P = i => clamp((at - i) / .999);
    frame(P(0)); deck(P(1)); wrap(P(2)); edges(P(3)); cover(P(4)); chimney(false); flashing(P(3));
  };
  new ResizeObserver(() => paint(last)).observe(canvas);
  return paint;
};
