// Renovations page: a kitchen remodeled step by step, from the old room to the finished one.
// window.kitchenPainter(canvas) returns paint(T). T runs 0 to 5, one unit per step:
// demolition, structure, walls and floors, cabinets, finishes. The finished room follows
// the white oak kitchen photo. Units are feet: x runs along the back wall, z towards the viewer.
window.kitchenPainter = canvas => {
  const g = canvas.getContext('2d');
  const W = 17, D = 13, H = 9, T = .45;
  const TH = .66, PH = .47, cT = Math.cos(TH), sT = Math.sin(TH), cP = Math.cos(PH), sP = Math.sin(PH);

  // Fixed randomness, so every frame draws the same boards and leaves
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out = v => 1 - Math.pow(1 - clamp(v), 3);
  const mix = (a, b, k) => a + (b - a) * k;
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
  const seg = (a, b, w, c) => { trace([a, b]); g.strokeStyle = c; g.lineWidth = Math.max(.6, K * w); g.lineCap = 'round'; g.stroke(); };
  const EDGE = 'rgba(70,50,32,.42)';
  // A box: only its top, front and right sides can ever be seen from here
  const TOP = 1.04, FRONT = .96, SIDE = .83;
  const box = (x, y, z, w, h, d, c, line = EDGE) => {
    const X = x + w, Y = y + h, Z = z + d;
    poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], tone(c, TOP), line);
    poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], tone(c, FRONT), line);
    poly([[X, y, z], [X, y, Z], [X, Y, Z], [X, Y, z]], tone(c, SIDE), line);
  };
  // Draw flat on a wall or the floor, in feet
  const flat = (o, u, v, fn) => {
    const a = px(...o), b = px(o[0] + u[0], o[1] + u[1], o[2] + u[2]), c = px(o[0] + v[0], o[1] + v[1], o[2] + v[2]);
    g.save(); g.transform(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]); fn(); g.restore();
  };
  const onZ = (z, fn) => flat([0, 0, z], [1, 0, 0], [0, 1, 0], fn);  // facing the viewer: (x, y)
  const onX = (x, fn) => flat([x, 0, 0], [0, 0, 1], [0, 1, 0], fn);  // facing right: (z, y)
  const onY = (y, fn) => flat([0, y, 0], [1, 0, 0], [0, 0, 1], fn);  // facing up: (x, z)
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  const grain = document.createElement('canvas'); grain.width = grain.height = 128;
  {
    const c = grain.getContext('2d'), im = c.createImageData(128, 128);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = rnd(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v > .5 ? 255 : 0; im.data[i + 3] = Math.abs(v - .5) * 90;
    }
    c.putImageData(im, 0, 0);
  }
  const speckle = (x, y, w, h, sx, sy, a) => {
    g.save(); g.globalAlpha *= a; g.beginPath(); g.rect(x, y, w, h); g.clip(); g.scale(sx, sy);
    g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(x / sx, y / sy, w / sx, h / sy); g.restore();
  };

  // Parts arrive from above, and old ones lift out
  const arrive = (p, fn, from = 1.8) => {
    if (p <= 0) return;
    if (p >= 1) return fn();
    g.save(); g.globalAlpha *= clamp(p * 2.2); g.translate(0, -(1 - out(p)) * from * K * cP); fn(); g.restore();
  };
  const leave = (q, fn) => {
    if (q >= 1) return;
    if (q <= 0) return fn();
    g.save(); g.globalAlpha *= 1 - q; g.translate(0, -q * q * 2.4 * K * cP); fn(); g.restore();
  };

  const PINE = [224, 187, 140], PLY = [208, 170, 122], TIMBER = [134, 91, 56], WHITE = [246, 243, 236], PAINT = [243, 238, 228];
  const OAK = [188, 142, 96], HONEY = [190, 124, 62], BRASS = [186, 144, 78], STEEL = [184, 188, 190], MARBLE = [248, 246, 242], LINEN = [226, 216, 200], BLACK = [36, 33, 31];

  // ---- Things worked out once
  const planks = [];
  for (let z = 0, r = 0; z < D - .01; z += .5, r++) for (let x = -rnd() * 4; x < W;) {
    const l = 3 + rnd() * 4, a = Math.max(0, x), b = Math.min(W, x + l);
    if (b > a) planks.push([a, z, b - a, r, .86 + rnd() * .24]);
    x += l;
  }
  const trees = Array.from({ length: 90 }, () => [rnd(), rnd(), .25 + rnd() * .55, rnd()]);
  const veins = Array.from({ length: 9 }, () => [rnd(), rnd(), rnd() - .5, rnd() - .5, rnd()]);
  const sprigs = Array.from({ length: 46 }, () => [-Math.PI * (.04 + rnd() * .92), .35 + rnd() * .95, rnd()]);

  const wood = (x, y, w, h, c, along = true) => { rect(x, y, w, h, c); speckle(x, y, w, h, along ? .12 : .012, along ? .012 : .12, .55); };
  const marble = (x, y, w, h) => {
    rect(x, y, w, h, tone(MARBLE));
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineCap = 'round';
    for (const [a, b, c, d, e] of veins) {
      const X = x + a * w, Y = y + b * h;
      g.strokeStyle = `rgba(140,134,128,${.14 + e * .2})`; g.lineWidth = .025 + e * .05;
      g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X + .7, Y + c, X + 1.3, Y + d * 1.4, X + 2.2, Y + c * 1.8 + .4); g.stroke();
    }
    g.restore();
  };
  // A cabinet front, drawn flat: frame, recessed panel, brass pull
  const front = (x, y, w, h, c, k, pull, metal = BRASS) => {
    rect(x, y, w, h, tone(c, k * .68)); rect(x + .025, y + .025, w - .05, h - .05, tone(c, k));
    const m = Math.min(.24, h * .24);
    if (h > .5) { rect(x + m, y + m, w - 2 * m, h - 2 * m, tone(c, k * .8)); rect(x + m + .03, y + m, w - 2 * m - .03, h - 2 * m - .045, tone(c, k * .95)); }
    if (pull === 'bar') rect(x + w / 2 - .32, y + h * .5 - .03 + (h > .9 ? h * .5 - .16 : 0), .64, .07, tone(metal, k));
    if (pull === 'l' || pull === 'r') rect(pull === 'l' ? x + .09 : x + w - .16, y + h - .85, .07, .55, tone(metal, k));
  };
  const glass = (x, y, w, h, k) => {
    rect(x, y, w, h, tone(WHITE, k * .68)); rect(x + .025, y + .025, w - .05, h - .05, tone(WHITE, k));
    const m = .17, gx = x + m, gw = w - 2 * m;
    const s = g.createLinearGradient(0, y + h, 0, y); s.addColorStop(0, 'rgb(255,233,193)'); s.addColorStop(1, 'rgb(214,196,168)');
    g.fillStyle = s; g.fillRect(gx, y + m, gw, h - 2 * m);
    for (let i = 1; i < 3; i++) { const Y = y + m + (h - 2 * m) * i / 3; rect(gx, Y, gw, .05, 'rgba(120,92,60,.5)'); for (let j = 0; j < 3; j++) rect(gx + .08 + j * gw / 3.2, Y + .05, gw / 5, .22 + (j % 2) * .12, 'rgba(255,255,255,.75)'); }
    rect(x + w / 2 - .025, y + m, .05, h - 2 * m, tone(WHITE, k)); rect(gx, y + h * .62, gw, .05, tone(WHITE, k));
  };

  // ---- Shell: floor, framing, walls. O is the window opening, which grows during the structure step
  const OLDW = [5.3, 7.5, 4.3, 7], NEWW = [3.3, 9.5, 3.75, 7.55];
  const hole = (O, fn) => { g.save(); g.beginPath(); g.rect(-T, 0, D + T, H); g.rect(O[0], O[2], O[1] - O[0], O[3] - O[2]); g.clip('evenodd'); fn(); g.restore(); };

  const outside = O => {
    const [a, b, c, d] = O;
    onX(-T, () => {
      g.save(); g.beginPath(); g.rect(a, c, b - a, d - c); g.clip();
      const s = g.createLinearGradient(0, d, 0, c); s.addColorStop(0, 'rgb(226,236,226)'); s.addColorStop(.45, 'rgb(170,192,130)'); s.addColorStop(1, 'rgb(96,126,66)');
      g.fillStyle = s; g.fillRect(a, c, b - a, d - c);
      for (const [u, v, r, t] of trees) {
        g.fillStyle = `rgba(${70 + t * 120 | 0},${108 + t * 96 | 0},${48 + t * 60 | 0},.42)`;
        g.beginPath(); g.arc(3 + u * 7, 3.6 + v * 3.1, r, 0, 7); g.fill();
      }
      g.restore();
    });
    poly([[-T, c, a], [0, c, a], [0, c, b], [-T, c, b]], tone(PAINT, TOP), EDGE);
    poly([[-T, c, a], [0, c, a], [0, d, a], [-T, d, a]], tone(PAINT, .9), EDGE);
  };

  const shell = (O, P0, P1, P2) => {
    box(-T, -.5, -T, W + T, .48, D + T, [196, 178, 152]);
    onY(0, () => {
      for (let z = 0; z < D; z += 4) for (let x = z % 8 ? -4 : 0; x < W; x += 8) {
        const a = Math.max(0, x), w = Math.min(W, x + 8) - a, d = Math.min(4, D - z);
        rect(a, z, w, d, tone(PLY, .97 + ((x + z) % 3) * .03)); speckle(a, z, w, d, .07, .03, .6);
        g.strokeStyle = 'rgba(80,52,28,.5)'; g.lineWidth = .04; g.strokeRect(a, z, w, d);
      }
    });
    if (P0 < 1) onY(.02, () => { // old checkerboard floor
      const q = span(P0, .5, .92);
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        const f = clamp(q * 3 - ((W - x) / W + (D - z) / D)); if (f >= 1) continue;
        g.globalAlpha = 1 - f; rect(x, z, 1.01, 1.01, (x + z) % 2 ? 'rgb(222,208,176)' : 'rgb(158,146,108)');
      }
      g.globalAlpha = 1;
    });
    const boards = span(P2, .3, 1);
    if (boards > 0) onY(.03, () => planks.forEach(([x, z, w, r, k]) => {
      const p = clamp(boards * 34 - r - x / W); if (p <= 0) return;
      g.globalAlpha = p; wood(x, z, w, .5, tone(OAK, k * 1.04)); rect(x, z + .47, w, .03, 'rgba(70,42,20,.35)'); rect(x + w - .025, z, .025, .5, 'rgba(70,42,20,.4)');
      g.globalAlpha = 1;
    }));

    // Back wall framing
    poly([[0, 0, -T], [W, 0, -T], [W, H, -T], [0, H, -T]], tone(PLY, .78));
    box(-T, 0, -T, W + T, .2, T, PINE);
    for (let x = 0; x <= W; x += 1.41) box(Math.min(x, W - .15), .2, -T, .15, H - .4, T, PINE);
    // Left wall framing, with the window opening cut through it
    hole(O, () => { onX(-T, () => rect(-T, 0, D + T, H, tone(PLY, .7))); });
    outside(O);
    box(-T, 0, 0, T, .2, D, PINE);
    for (let z = .2; z <= D; z += 1.41) {
      const s = Math.min(z, D - .15);
      if (s > O[0] - .1 && s < O[1]) { box(-T, .2, s, T, O[2] - .35, .15, PINE); box(-T, O[3], s, T, H - .2 - O[3], .15, PINE); }
      else box(-T, .2, s, T, H - .4, .15, PINE);
    }
    box(-T, O[2] - .15, O[0], T, .15, O[1] - O[0], PINE);
    box(-T, O[3], O[0] - .15, T, .5, O[1] - O[0] + .3, PINE.map(v => v * .95));
    box(-T, .2, O[0] - .15, T, H - .4, .15, PINE); box(-T, .2, O[1], T, H - .4, .15, PINE);

    // Wiring and plumbing
    const rough = span(P1, .55, 1);
    if (rough > 0 && P2 < .5) {
      const run = (fn, pts, c, w) => {
        let len = 0; const L = pts.map((p, i) => i ? len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), end = len * rough;
        fn(() => {
          g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(...pts[0]);
          for (let i = 1; i < pts.length; i++) { const f = clamp((end - L[i - 1]) / (L[i] - L[i - 1])); if (f <= 0) break; g.lineTo(mix(pts[i - 1][0], pts[i][0], f), mix(pts[i - 1][1], pts[i][1], f)); }
          g.stroke();
        });
      };
      const zf = fn => onZ(-.05, fn), xf = fn => onX(-.05, fn);
      run(zf, [[16.5, 8.5], [16.5, 6.4], [1, 6.4], [1, 4.2]], 'rgb(232,190,52)', .1);
      run(zf, [[12, 6.4], [12, 4.2]], 'rgb(232,190,52)', .1); run(zf, [[5.6, 6.4], [5.6, 4.2]], 'rgb(232,190,52)', .1);
      run(xf, [[2, .3], [2, 1.6], [6.3, 1.6], [6.3, 2.7]], 'rgb(200,66,48)', .12); run(xf, [[2.5, .3], [2.5, 1.1], [6.9, 1.1], [6.9, 2.7]], 'rgb(58,106,170)', .12);
      if (rough > .8) onZ(-.03, () => [1, 5.6, 12].forEach(x => rect(x - .2, 3.8, .4, .55, 'rgb(52,96,160)')));
    }

    // Wall surfaces: the old ones come off sheet by sheet, the new ones go up the same way
    const sheet = (n, w, face, draw, state) => { for (let i = 0; i < n; i++) state(i, n, () => face(() => draw(i * w, Math.min(w, (n === 5 ? W : D) - i * w)))); };
    if (P0 < 1) {
      const c = [229, 211, 166], off = (i, n, fn) => leave(part(span(P0, .55, 1), i, n, .5), fn);
      sheet(5, 4, fn => onZ(0, fn), (x, w) => { rect(x, 0, w + .01, H, tone(c, .97)); rect(x, 7.9, w + .01, .5, 'rgba(150,92,60,.4)'); }, off);
      sheet(4, 4, fn => onX(0, () => hole(O, fn)), (z, w) => { rect(z, 0, w + .01, H, tone(c, .87)); rect(z, 7.9, w + .01, .5, 'rgba(150,92,60,.4)'); }, off);
    }
    const hang = span(P2, 0, .42);
    if (hang > 0) {
      const up = (i, n, fn) => arrive(part(hang, i, n, .45), fn, 1.2), done = span(P2, .4, .62);
      const board = (k) => (x, w) => {
        rect(x, 0, w + .01, H, tone([222, 220, 214].map((v, i) => mix(v, PAINT[i], done)), k));
        if (done < 1) { g.globalAlpha *= 1 - done; rect(x + w - .06, 0, .12, H, 'rgba(255,255,255,.75)'); rect(x, 4.4, w, .1, 'rgba(255,255,255,.75)'); }
      };
      sheet(5, 4, fn => onZ(0, fn), board(.99), up);
      sheet(4, 4, fn => onX(0, () => hole(O, fn)), board(.89), up);
    }
    box(-T, H - .2, -T, W + T, .2, T, PINE); box(-T, H - .2, 0, T, .2, D, PINE);
    arrive(span(P2, .42, .62), () => { // new window
      const [a, b, c, d] = O, n = 3, w = (b - a) / n, k = tone(BLACK);
      onX(-.16, () => {
        rect(a, c, b - a, d - c, 'rgba(255,255,255,.1)');
        for (let i = 0; i < n; i++) {
          const z = a + i * w; g.strokeStyle = k; g.lineWidth = .17; g.strokeRect(z + .085, c + .085, w - .17, d - c - .17);
          rect(z + w / 2 - .03, c, .06, d - c, k); for (const f of [.34, .67]) rect(z, c + (d - c) * f, w, .06, k);
        }
      });
      const trim = 'rgb(236,231,221)';
      onX(.02, () => { rect(a - .3, d, b - a + .6, .34, trim); rect(a - .3, c - .1, .3, d - c + .1, trim); rect(b, c - .1, .3, d - c + .1, trim); });
      box(0, c - .25, a - .4, .3, .17, b - a + .8, WHITE);
    });
  };

  // ---- The old kitchen
  const oldKitchen = P => {
    if (P >= .8) return;
    const Q = span(P, .14, .8), n = 9, go = (i, fn) => leave(part(Q, i, n, .3), fn);
    const LAM = [150, 112, 78], fr = (x, y, w, h, k, p) => front(x, y, w, h, HONEY, k, p, [96, 72, 44]);
    go(3, () => { // back run
      box(2.1, 0, 0, 3.2, 3, 2, HONEY); onZ(2, () => { for (let i = 0; i < 2; i++) { fr(2.1 + i * 1.6, .35, 1.6, 1.9, .95, i ? 'l' : 'r'); fr(2.1 + i * 1.6, 2.25, 1.6, .75, .95, 'bar'); } });
      box(2.1, 3, 0, 3.2, .16, 2.12, LAM);
    });
    go(2, () => { // coil range and a white fridge
      box(5.3, 0, 0, 2.6, 3.1, 2.1, [236, 232, 222]); box(5.3, 3.1, 0, 2.6, .7, .3, [228, 224, 214]);
      onZ(2.1, () => { rect(5.6, .9, 2, 1.3, 'rgb(74,70,66)'); rect(5.55, 2.45, 2.1, .1, 'rgb(150,148,144)'); });
      onY(3.11, () => [[6, .7], [7.2, .7], [6, 1.6], [7.2, 1.6]].forEach(([x, z]) => { g.strokeStyle = 'rgb(60,56,54)'; g.lineWidth = .1; g.beginPath(); g.arc(x, z, .32, 0, 7); g.stroke(); g.beginPath(); g.arc(x, z, .14, 0, 7); g.stroke(); }));
    });
    go(1, () => { box(8.4, 0, 0, 2.7, 6.2, 2.3, [238, 235, 226]); onZ(2.3, () => { rect(8.4, 4.3, 2.7, .06, 'rgba(60,50,40,.6)'); rect(8.6, 2.9, .1, 1.1, 'rgb(150,148,144)'); rect(8.6, 4.6, .1, .9, 'rgb(150,148,144)'); }); });
    go(0, () => { box(1.2, 5.3, 0, 4.1, 2.5, 1.1, HONEY); onZ(1.1, () => { for (let i = 0; i < 3; i++) fr(1.2 + i * 1.367, 5.3, 1.367, 2.5, .95, i % 2 ? 'l' : 'r'); }); });
    go(5, () => { // window run
      box(0, 0, 0, 2, 3, 12, HONEY);
      onX(2, () => { for (let i = 1; i < 6; i++) { fr(i * 2, .35, 2, 1.9, .83, i % 2 ? 'l' : 'r'); fr(i * 2, 2.25, 2, .75, .83, 'bar'); } });
      box(0, 3, 0, 2.12, .16, 12, LAM);
      onY(3.17, () => { rect(.4, 5.4, 1.3, 2, 'rgb(150,152,152)'); rect(.52, 5.52, 1.06, .85, 'rgb(112,114,114)'); rect(.52, 6.45, 1.06, .85, 'rgb(112,114,114)'); });
      seg([.3, 3.2, 6.4], [.3, 3.9, 6.4], .08, tone(STEEL, .8)); seg([.3, 3.9, 6.4], [1, 3.9, 6.4], .08, tone(STEEL, .8));
    });
    go(4, () => { box(0, 5.3, 8.4, 1.1, 2.5, 3.6, HONEY); onX(1.1, () => { fr(8.4, 5.3, 1.8, 2.5, .83, 'r'); fr(10.2, 5.3, 1.8, 2.5, .83, 'l'); }); });
    // The wall that closed the room in, with its doorway
    const w = span(Q, .55, 1), h = 1 - w * w;
    if (w < 1) {
      const c = [214, 190, 142], y = H * h, stripes = (x, n) => onZ(7.3, () => { for (let i = 0; i < n; i += .5) rect(x + i, 0, .22, y, 'rgba(142,96,60,.2)'); });
      box(9.6, 0, 6.85, 1.2, y, T, c); stripes(9.6, 1.2);
      if (y > 6.8) { box(10.8, 6.8, 6.85, 2.6, y - 6.8, T, c); }
      box(13.4, 0, 6.85, W - 13.4, y, T, c); stripes(13.4, W - 13.4);
    }
    go(0, () => { // table
      const c = [142, 92, 52];
      for (const [x, z] of [[12.1, 9.1], [15, 9.1], [12.1, 11.2], [15, 11.2]]) box(x, 0, z, .22, 2.4, .22, c);
      box(11.8, 2.4, 8.8, 3.8, .16, 3, c);
    });
  };

  // ---- The new kitchen
  const beam = P => {
    arrive(span(P, .3, .55), () => { box(16.35, 0, 6.85, .6, H - .8, .6, TIMBER); onZ(7.45, () => speckle(16.35, 0, .6, H - .8, .012, .12, .6)); });
    arrive(span(P, .4, .7), () => { box(0, H - .8, 6.8, W, .8, .7, TIMBER); onZ(7.5, () => speckle(0, H - .8, W, .8, .12, .012, .7)); }, 1.1);
  };

  const cabinetsBack = (P, right, P4) => {
    const go = (i, fn) => arrive(part(P, i, 9, .3), fn);
    const base = (x, w, n) => { box(x, 0, 0, w, .35, 1.75, [120, 110, 98]); box(x, .35, 0, w, 2.65, 2, WHITE); onZ(2, () => { for (let i = 0; i < n; i++) { const u = w / n; front(x + i * u, .35, u, 1.85, WHITE, .97, i % 2 ? 'l' : 'r'); front(x + i * u, 2.2, u, .8, WHITE, .97, 'bar'); } }); };
    const upper = (x, w, n) => { box(x, 4.95, 0, w, 3.3, 1.15, WHITE); onZ(1.15, () => { for (let i = 0; i < n; i++) glass(x + i * w / n, 4.95, w / n, 3.3, .97); }); };
    if (!right) { go(0, () => box(0, .35, 0, 2.05, 2.65, 2.1, WHITE)); go(1, () => base(2.1, 5, 3)); go(4, () => upper(3.5, 3.1, 2)); return; }
    go(2, () => base(10.3, 3.2, 2));
    finishRight(P4);
    go(3, () => { box(13.5, 0, 0, 3.2, 8.1, 2.2, WHITE); onZ(2.2, () => { for (let i = 0; i < 2; i++) { front(13.5 + i * 1.6, .3, 1.6, 4.9, WHITE, .97, i ? 'l' : 'r'); front(13.5 + i * 1.6, 5.25, 1.6, 2.75, WHITE, .97); } }); });
    go(5, () => upper(10.8, 2.7, 2));
  };
  const cabinetsLeft = P => arrive(part(P, 5, 9, .3), () => {
    box(0, 0, 2.1, 1.75, .35, 10.3, [120, 110, 98]); box(0, .35, 2.1, 2, 2.65, 10.3, WHITE);
    onX(2, () => {
      front(2.1, .35, 1.6, 1.85, WHITE, .86, 'r'); front(2.1, 2.2, 1.6, .8, WHITE, .86, 'bar'); front(3.7, .35, 1.6, 1.85, WHITE, .86, 'l'); front(3.7, 2.2, 1.6, .8, WHITE, .86, 'bar');
      front(5.3, .35, 1.3, 1.7, WHITE, .86, 'r'); front(6.6, .35, 1.3, 1.7, WHITE, .86, 'l');
      for (let i = 0; i < 2; i++) for (const [y, h] of [[.35, 1], [1.35, .95], [2.3, .7]]) front(7.9 + i * 2.25, y, 2.25, h, WHITE, .86, 'bar');
    });
  });
  const island = P => arrive(part(P, 8, 9, .3), () => {
    box(4.9, 0, 5.9, 5.8, 3, 2.4, OAK);
    onZ(8.3, () => { wood(4.9, 0, 5.8, 3, tone(OAK, .96), false); for (let i = 0; i < 4; i++) { const x = 5.1 + i * 1.4; rect(x, .5, 1.2, 2.2, tone(OAK, .72)); wood(x + .04, .5, 1.16, 2.15, tone(OAK, .88), false); } rect(4.9, 0, 5.8, .32, tone(OAK, .82)); });
    onX(10.7, () => { wood(5.9, 0, 2.4, 3, tone(OAK, .8), false); for (let i = 0; i < 2; i++) { const z = 6.08 + i * 1.05; rect(z, .5, .95, 2.2, tone(OAK, .6)); wood(z, .5, .91, 2.15, tone(OAK, .73), false); } rect(5.9, 0, 2.4, .32, tone(OAK, .68)); });
  });

  const slab = (x, z, w, d, y = 3) => { box(x, y, z, w, .17, d, MARBLE, 'rgba(110,100,90,.4)'); onY(y + .172, () => marble(x, z, w, d)); };
  const foliage = (x, y, z, s, flowers) => {
    const [X, Y] = px(x, y, z);
    sprigs.forEach(([a, r, t], i) => {
      const u = X + Math.cos(a) * r * s * K, v = Y + Math.sin(a) * r * s * .85 * K;
      if (!flowers && i % 3 === 0) { g.strokeStyle = 'rgba(86,96,52,.8)'; g.lineWidth = K * .03; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X, v, u, v); g.stroke(); }
      g.fillStyle = `rgb(${72 + t * 60 | 0},${98 + t * 54 | 0},${50 + t * 34 | 0})`;
      g.beginPath(); g.ellipse(u, v, .17 * s * K, .075 * s * K, a + t, 0, 7); g.fill();
    });
    if (flowers) [[-.45, -.45], [.1, -.7], [.5, -.4], [0, -.3]].forEach(([a, b]) => { g.fillStyle = 'rgb(250,248,238)'; g.beginPath(); g.arc(X + a * s * K, Y + b * s * K, .3 * s * K, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,150,120,.45)'; g.lineWidth = K * .02; g.stroke(); });
  };
  const pot = (x, y, z, r, h, c) => {
    const [X, Y] = px(x, y, z), R = r * K, Hh = h * K * cP;
    const s = g.createLinearGradient(X - R, 0, X + R, 0); s.addColorStop(0, tone(c, 1.05)); s.addColorStop(1, tone(c, .72));
    g.fillStyle = s; g.beginPath(); g.moveTo(X - R * .6, Y); g.bezierCurveTo(X - R * 1.5, Y - Hh * .6, X - R * .9, Y - Hh * .9, X - R * .6, Y - Hh);
    g.lineTo(X + R * .6, Y - Hh); g.bezierCurveTo(X + R * .9, Y - Hh * .9, X + R * 1.5, Y - Hh * .6, X + R * .6, Y); g.closePath(); g.fill();
  };

  const finishBack = P => {
    const splash = span(P, 0, .22);
    if (splash > 0) onZ(.03, () => { g.globalAlpha = splash; g.save(); g.beginPath(); g.rect(0, 3.1, 13.5, 1.9); g.rect(6.6, 4.9, 4.2, 3.4); g.clip(); marble(0, 3.1, 13.5, 5.2); g.restore(); });
  };
  const finishBackFront = P => {
    arrive(span(P, .05, .25), () => { slab(0, 0, 2.1, 2.1); slab(2.1, 0, 5, 2.12); });
    arrive(span(P, .16, .36), () => { // range
      box(7.15, 0, 0, 3.1, 3.12, 2.2, STEEL);
      onZ(2.2, () => { rect(7.15, 0, 3.1, .3, 'rgb(60,58,56)'); rect(7.5, .75, 2.4, 1.25, 'rgb(44,42,42)'); rect(7.6, .85, 1, 1.05, 'rgba(255,255,255,.08)'); rect(7.4, 2.2, 2.6, .09, 'rgb(236,238,238)'); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgb(52,50,50)'; g.beginPath(); g.arc(7.5 + i * .48, 2.72, .13, 0, 7); g.fill(); } });
      onY(3.13, () => { rect(7.3, .25, 2.8, 1.75, 'rgb(40,38,38)'); g.strokeStyle = 'rgb(104,102,100)'; g.lineWidth = .05; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(7.4 + i * .43, .3); g.lineTo(7.4 + i * .43, 1.95); g.stroke(); } });
    });
    arrive(span(P, .24, .44), () => { // plaster hood with its oak band
      const c = [240, 235, 226], y0 = 5.85, y1 = 8.75, curve = [], n = 14;
      for (let i = 0; i <= n; i++) { const t = i / n, k = Math.pow(1 - t, 2.1); curve.push([mix(.95, 0, k), mix(y0, y1, t), mix(1.1, 1.95, k)]); }
      const L = 7, R = 10.4;
      poly([...curve.map(([d, y, z]) => [L + d, y, z]), ...curve.slice().reverse().map(([d, y, z]) => [R - d, y, z])], tone(c, .98), EDGE);
      poly([...curve.map(([d, y, z]) => [R - d, y, z]), [R - .95, y1, 0], ...curve.slice().reverse().map(([d, y]) => [R - d, y, 0])], tone(c, .84), EDGE);
      poly([[L + .95, y1, 0], [R - .95, y1, 0], [R - .95, y1, 1.1], [L + .95, y1, 1.1]], tone(c, 1.03), EDGE);
      box(L - .05, 5.4, 0, R - L + .1, .5, 2, TIMBER.map(v => v * 1.2)); onZ(2, () => speckle(L - .05, 5.4, R - L + .1, .5, .12, .012, .7));
    });
    arrive(span(P, .5, .64), () => { box(5.9, 3.17, .25, .7, 1.25, .12, OAK); box(5.4, 3.17, .4, .6, .95, .12, TIMBER.map(v => v * 1.15)); });
  };
  const finishRight = P => {
    arrive(span(P, .05, .25), () => slab(10.3, 0, 3.2, 2.12));
    arrive(span(P, .5, .64), () => { pot(11.2, 3.17, .9, .22, .5, [232, 226, 214]); seg([11.1, 3.6, .9], [11, 4.25, .9], .07, tone(OAK, .9)); seg([11.25, 3.6, .9], [11.4, 4.2, .9], .07, tone(OAK, .8)); });
  };
  const finishLeft = P => {
    arrive(span(P, .1, .3), () => {
      slab(0, 2.1, 2.12, 3.2); box(.35, 2.05, 5.3, 1.85, 1.1, 2.6, [250, 249, 245]);
      onY(3.16, () => { rect(0, 5.3, .4, 2.6, tone(MARBLE)); rect(.6, 5.5, 1.35, 2.2, 'rgb(206,203,197)'); rect(.6, 5.5, .3, 2.2, 'rgb(184,181,175)'); });
      slab(0, 7.9, 2.12, 4.5);
    });
    arrive(span(P, .34, .5), () => { // brass faucet
      const c = tone(BRASS), top = [[.22, 3.2, 6.6], [.22, 4.5, 6.6], [.35, 4.85, 6.6], [.65, 4.98, 6.6], [.95, 4.85, 6.6], [1.02, 4.5, 6.6]];
      for (let i = 1; i < top.length; i++) seg(top[i - 1], top[i], .1, c); seg([.22, 3.45, 6.6], [.3, 3.6, 7], .07, c);
    });
    arrive(span(P, .4, .58), () => { // oak shelves
      for (const y of [4.9, 6.1, 7.3]) { box(0, y, 10.1, .95, .17, 2.5, OAK); }
      pot(.5, 5.07, 10.7, .2, .32, [236, 230, 218]); pot(.5, 5.07, 11.5, .26, .26, TIMBER); pot(.5, 6.27, 10.8, .26, .24, [240, 236, 228]); pot(.5, 6.27, 11.8, .2, .4, [206, 190, 166]); pot(.5, 7.47, 11.3, .26, .36, [150, 140, 126]);
      foliage(.5, 7.95, 11.3, .7);
    });
    arrive(span(P, .55, .7), () => { pot(1, 3.17, 9.1, .3, .55, [168, 158, 144]); foliage(1, 3.8, 9.1, .75, true); });
  };
  const rug = P => { const p = span(P, .3, .5); if (p > 0) onY(.05, () => { g.globalAlpha = p; rect(2.5, 4.6, 1.75, 4.6, 'rgb(150,112,88)'); rect(2.62, 4.72, 1.51, 4.36, 'rgb(206,190,166)'); rect(2.82, 4.92, 1.11, 3.96, 'rgb(132,104,90)'); g.fillStyle = 'rgb(214,198,172)'; for (let z = 5.3; z < 8.8; z += .7) { g.beginPath(); g.moveTo(3.37, z - .28); g.lineTo(3.72, z); g.lineTo(3.37, z + .28); g.lineTo(3.02, z); g.fill(); } }); };
  const finishIsland = P => {
    arrive(span(P, .2, .4), () => slab(4.5, 5.5, 6.6, 3.7));
    arrive(span(P, .58, .74), () => {
      onY(3.19, () => { g.fillStyle = tone(TIMBER, 1.15); g.beginPath(); g.arc(7.6, 7, .72, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,34,16,.6)'; g.lineWidth = .05; g.stroke(); });
      foliage(7.6, 4.25, 7, 1.35); pot(7.6, 3.2, 7, .36, .95, [226, 218, 204]);
    });
    [5.7, 7.1, 8.5, 9.9].forEach((x, i) => arrive(part(span(P, .46, .86), i, 4, .4), () => { // stools
      const z = 8.75, w = 1, leg = [150, 106, 66];
      for (const [a, b] of [[0, 0], [w - .12, 0], [0, 1], [w - .12, 1]]) box(x - w / 2 + a, 0, z + b, .12, 1.9, .12, leg);
      box(x - w / 2, .6, z + 1.02, w, .09, .08, leg); box(x + w / 2 - .1, .6, z, .08, .09, 1.1, leg);
      box(x - w / 2 - .04, 1.9, z - .05, w + .08, .3, 1.2, LINEN); box(x - w / 2 - .02, 2.2, z + .95, w + .04, 1.35, .2, LINEN);
    }));
  };
  const lamps = [[6.1, 7.1], [9.3, 7.1]];
  const pendants = P => lamps.forEach(([x, z], i) => arrive(span(P, .62 + i * .06, .8 + i * .06), () => {
    const y = 5.15, a = .42, b = .6, h = 1.15, c = tone(BLACK), q = (s, k, Y) => [x + s * k, Y, z];
    const ring = (r, Y) => [[x - r, Y, z - r], [x + r, Y, z - r], [x + r, Y, z + r], [x - r, Y, z + r]];
    const lo = ring(a, y), hi = ring(b, y + h), tip = [x, y + h + .55, z];
    seg(tip, [x, H - .8, z], .05, c);
    poly([lo[3], lo[2], hi[2], hi[3]], 'rgba(255,236,196,.28)'); poly([lo[2], lo[1], hi[1], hi[2]], 'rgba(255,226,176,.22)');
    for (let j = 0; j < 4; j++) { seg(lo[j], lo[(j + 1) % 4], .06, c); seg(hi[j], hi[(j + 1) % 4], .06, c); seg(lo[j], hi[j], .06, c); seg(hi[j], tip, .06, c); }
    for (const s of [-.17, 0, .17]) { seg(q(s, 1, y + .15), q(s, 1, y + .5), .08, 'rgb(236,214,170)'); }
  }));
  const glow = P => {
    const p = out(span(P, .84, 1)); if (p <= 0) return;
    const spot = (x, y, z, r, a) => {
      const [X, Y] = px(x, y, z), s = g.createRadialGradient(X, Y, 0, X, Y, r * K);
      s.addColorStop(0, `rgba(255,214,140,${a * p})`); s.addColorStop(.35, `rgba(255,196,112,${a * .35 * p})`); s.addColorStop(1, 'rgba(255,190,100,0)');
      g.fillStyle = s; g.fillRect(X - r * K, Y - r * K, 2 * r * K, 2 * r * K);
    };
    lamps.forEach(([x, z]) => { spot(x, 5.7, z, 3, .5); spot(x, 5.72, z, .55, .95); spot(x, 3.3, z, 1.8, .22); });
    spot(5, 4.85, .4, 1.7, .4); spot(12.1, 4.85, .4, 1.6, .4); spot(8.7, 5.3, .8, 1.5, .34);
  };

  // ---- Fit the room to the canvas and paint
  let last = 0;
  const view = { l: -8.75, r: 14.1, t: -8.75, b: 10.05 };
  canvas.style.aspectRatio = `${view.r - view.l}/${view.b - view.t}`;
  const paint = at => {
    last = at;
    const w = canvas.clientWidth, r = Math.min(2, devicePixelRatio || 1); if (!w) return;
    const cw = Math.round(w * r), ch = Math.round(cw * (view.b - view.t) / (view.r - view.l));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    K = cw / (view.r - view.l); OX = -view.l * K; OY = -view.t * K;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cw, ch);
    const P = i => clamp((at - i) / .999), e = out(span(P(1), 0, .35));
    shell(OLDW.map((v, i) => mix(v, NEWW[i], e)), P(0), P(1), P(2));
    oldKitchen(P(0));
    finishBack(P(4)); cabinetsBack(P(3)); finishBackFront(P(4)); cabinetsBack(P(3), true, P(4)); cabinetsLeft(P(3)); finishLeft(P(4)); rug(P(4));
    island(P(3)); finishIsland(P(4)); beam(P(1)); pendants(P(4)); glow(P(4));
  };
  new ResizeObserver(() => paint(last)).observe(canvas);
  return paint;
};
