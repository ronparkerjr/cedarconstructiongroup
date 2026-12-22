(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));

  // Header: becomes a fixed bar once you scroll past the first part of the page
  const top = $('.top');
  const stick = () => top.classList.toggle('stuck', scrollY > 260);
  addEventListener('scroll', stick, { passive: true }); stick();

  // Menus
  const drop = $('.nav details');
  document.addEventListener('click', e => { if (!drop.contains(e.target)) drop.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && drop.open) { drop.open = false; $('summary', drop).focus(); }
  });
  const sheet = $('.sheet');
  $('.burger').addEventListener('click', () => sheet.showModal());
  $('.sheet-h button').addEventListener('click', () => sheet.close());

  // Image reveals
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.pic').forEach(p => io.observe(p));

  // House drawing. p runs 0–5: one unit per service, in the order a house is built.
  const painter = svg => {
    const parts = $$('[data-fx]', svg).map(el => ({ el, fx: el.dataset.fx, a: +el.dataset.a, b: +el.dataset.b, last: -1 }));
    parts.filter(o => o.fx === 'draw').forEach(o => { o.el.style.strokeDasharray = '1 1'; });
    return p => parts.forEach(o => {
      let t = clamp((p - o.a) / (o.b - o.a));
      t = t * t * (3 - 2 * t);
      if (t === o.last) return;
      o.last = t;
      if (o.fx === 'draw') { o.el.style.strokeDashoffset = 1 - t; o.el.style.visibility = t ? 'visible' : 'hidden'; }
      else if (o.fx === 'rise') o.el.setAttribute('y', 1086 - 1086 * t);
      else o.el.style.opacity = o.fx === 'in' ? t : 1 - t;
    });
  };

  const seq = $('.seq');
  if (seq) {
    const paint = painter($('.house', seq));
    if (calm) paint(5);
    else {
      seq.classList.add('live');
      const items = $$('.steps li', seq), btns = $$('.rail button', seq);
      const span = () => seq.offsetHeight - innerHeight;
      let queued = false;
      const run = () => {
        queued = false;
        const p = clamp(-seq.getBoundingClientRect().top / span()) * 5.25;
        const n = Math.min(4, Math.floor(p));
        paint(p);
        items.forEach((li, i) => li.classList.toggle('on', i === n));
        btns.forEach((b, i) => {
          b.classList.toggle('on', i === n);
          b.style.setProperty('--p', clamp(p - i));
          i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
        });
      };
      const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
      addEventListener('scroll', ask, { passive: true });
      addEventListener('resize', ask);
      btns.forEach((b, i) => b.addEventListener('click', () =>
        scrollTo({ top: seq.offsetTop + span() * (i + .82) / 5.25 })));
      run();
    }
  }

  // Service pages: build the house up to this trade when it scrolls into view
  $$('[data-build]').forEach(svg => {
    const paint = painter(svg), end = +svg.dataset.build;
    if (calm) return paint(end);
    paint(0);
    new IntersectionObserver((es, ob) => {
      if (!es[0].isIntersecting) return;
      ob.disconnect();
      const t0 = performance.now(), ms = 900 + end * 550;
      const tick = t => { const k = clamp((t - t0) / ms); paint(end * k); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { threshold: .3 }).observe(svg);
  });

  // Service-area map
  const map = $('.map');
  if (map) {
    const hot = names => {
      map.classList.toggle('hot', !!names);
      $$('[data-t]', map).forEach(e => e.classList.toggle('hit',
        !!names && names.includes(e.dataset.t) && (e.tagName === 'circle' || names.length === 1)));
    };
    $$('.region').forEach(r => {
      const towns = $$('li', r);
      $('h3', r).addEventListener('pointerenter', () => hot(towns.map(t => t.textContent)));
      towns.forEach(t => t.addEventListener('pointerenter', () => hot([t.textContent])));
      r.addEventListener('pointerleave', () => hot(null));
    });
    $$('circle', map).forEach(c => {
      c.addEventListener('pointerenter', () => hot([c.dataset.t]));
      c.addEventListener('pointerleave', () => hot(null));
    });
  }

  // Contact form: opens a pre-filled email. Swap for a form service at launch.
  const form = $('form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const body = ['Name', 'Email', 'Phone', 'Type of project', 'Desired timeline', 'Message']
      .filter(k => d.get(k)).map(k => `${k}: ${d.get(k)}`);
    if (d.get('Updates')) body.push('Please add me to the email list.');
    location.href = `mailto:info@cedarconstructiongroup.com?subject=${encodeURIComponent('Project inquiry: ' + d.get('Type of project'))}&body=${encodeURIComponent(body.join('\n'))}`;
    $('.status').textContent = 'Your email app should now be open with your details filled in. Press send there to reach us. If nothing opened, call (207) 558-8524.';
  });
})();
// Preselect the project type when arriving from a service page
(() => {
  const type = new URLSearchParams(location.search).get('type'), sel = document.querySelector('form select');
  if (type && sel) [...sel.options].forEach(o => { if (o.text === type) o.selected = true; });
})();
