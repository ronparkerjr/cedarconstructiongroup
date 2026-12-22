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
  // Mouse: opens on hover, with a short grace period on leaving. Touch and keyboard still press to toggle.
  let hover = false, leave = 0;
  drop.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(leave); hover = drop.open = true;
  });
  drop.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    hover = false; leave = setTimeout(() => { drop.open = false; }, 220);
  });
  $('summary', drop).addEventListener('click', e => { if (hover && e.detail) e.preventDefault(); });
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

  // Home hero: once the lights are on, drop the mask so the full photo always shows
  const lights = $('.scene .on');
  if (lights) setTimeout(() => { lights.style.animation = 'none'; lights.style.webkitMaskImage = lights.style.maskImage = 'none'; }, 3400);

  // Hardscaping photo: light it once most of it is in view
  $$('.glow').forEach(g => new IntersectionObserver((es, ob) => {
    if (es[es.length - 1].isIntersecting) { g.classList.add('lit'); ob.disconnect(); }
  }, { threshold: .6 }).observe(g));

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

  // Plays the build from bare ground to finished home, with a button on the picture.
  // onStep(n, t) runs on every frame: n is the current stage (0-4), t the exact position (0-5).
  // own is the stage to linger on, for pages about a single trade.
  const player = (house, onStep, own = -1, paint = painter(house)) => {
    const UNIT = 2200;  // ms per stage
    const BUILD = .68;  // share of each stage spent building; the rest holds so it can be read
    const LINGER = 2000;  // extra ms on a picked stage, before carrying on
    const stage = document.createElement('div'), ctl = document.createElement('button');
    stage.className = 'stage'; house.replaceWith(stage);
    ctl.type = 'button'; ctl.innerHTML = '<i aria-hidden="true"></i><span></span>';
    stage.append(house, ctl);

    let t = 0, playing = true, seen = false, over = false, raf = 0, prev = 0, pick = own, wait = own < 0 ? 0 : LINGER;

    const show = () => {
      const n = Math.min(4, Math.floor(t));
      paint(n + Math.min(1, (t - n) / BUILD) * .999);
      onStep(n, t);
      const state = playing && seen ? 'pause' : t >= 5 ? 'again' : 'play';
      if (ctl.className !== 'ctl ' + state) {
        ctl.className = 'ctl ' + state;
        $('span', ctl).textContent = { pause: 'Pause', again: 'Watch it again', play: 'Watch it get built' }[state];
      }
    };
    const tick = now => {
      raf = 0;
      if (!playing || !seen) return;
      const real = Math.max(0, now - prev), dt = Math.min(100, real);  // a frame can be stamped just before the click
      prev = now;
      if (!over) {
        const next = t + dt / UNIT;
        if (wait > 0 && pick < 4 && t < pick + 1 && next >= pick + 1) { wait -= real; t = pick + .999; }
        else t = Math.min(5, next);
      }
      if (t >= 5) playing = false;
      show();
      run();
    };
    const run = () => { if (playing && seen && !raf) raf = requestAnimationFrame(tick); };
    const start = () => { playing = seen = true; prev = performance.now(); show(); run(); };

    ctl.addEventListener('click', () => {
      if (playing && seen) { playing = false; show(); return; }
      if (t >= 5) { t = 0; pick = own; wait = own < 0 ? 0 : LINGER; }
      start();
    });
    new IntersectionObserver(es => {
      // Start only once the whole house is in view; pause when most of it has gone
      const r = es[es.length - 1].intersectionRatio;
      seen = r >= .85 || (seen && r > .3);
      prev = performance.now(); show(); run();
    }, { threshold: [.3, .85], rootMargin: '-60px 0px 0px' }).observe(stage);
    show();
    return {
      jump: i => { t = pick = i; wait = LINGER; start(); },
      hold: v => { over = v; },
    };
  };

  // Home page: the services change alongside the build
  const seq = $('.seq');
  if (seq) {
    const house = $('.house', seq);
    if (calm) painter(house)(5);
    else {
      seq.classList.add('live');
      const items = $$('.steps li', seq), btns = $$('.rail button', seq);
      const play = player(house, (n, t) => {
        items.forEach((li, i) => li.classList.toggle('on', i === n));
        btns.forEach((b, i) => {
          b.classList.toggle('on', i === n);
          b.style.setProperty('--p', clamp(t - i));
          i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
        });
      });
      // Picking a service jumps to its stage, then the build carries on to the finished home
      btns.forEach((b, i) => b.addEventListener('click', () => play.jump(i)));
      // Hold still while someone is reaching for the link in the text
      $$('.steps a', seq).forEach(a => {
        a.addEventListener('pointerenter', e => play.hold(e.pointerType === 'mouse'));
        a.addEventListener('pointerleave', () => play.hold(false));
        a.addEventListener('focus', () => play.hold(a.matches(':focus-visible')));
        a.addEventListener('blur', () => play.hold(false));
      });
    }
  }

  // Service pages: same build, lingering on this page's trade
  const where = $('.where');
  if (where) {
    const house = $('.house', where), links = $$('.crumbs a', where);
    if (calm) painter(house)(5);
    else player(house, (n, t) => links.forEach((l, i) => {
      l.classList.toggle('now', i === n && t < 5);
      l.style.setProperty('--p', clamp(t - i));
    }), links.findIndex(l => l.hasAttribute('aria-current')));
  }

  // Roofing, renovations, hardscaping and excavation: a cutaway that goes together step by step (drawn by roof.js, kitchen.js, patio.js or dig.js)
  const art = $('.anatomy canvas'), painterFor = window.roofPainter || window.kitchenPainter || window.patioPainter || window.digPainter;
  if (art && painterFor) {
    const paint = painterFor(art), rows = $$('.layers button');
    if (calm) { paint(5); rows.forEach(b => { b.disabled = true; }); }
    else {
      const cap = document.createElement('p');
      cap.className = 'cap'; cap.setAttribute('aria-hidden', 'true');
      const play = player(art, (n, t) => {
        cap.textContent = t >= 5 ? art.dataset.done : `${n + 1}. ${$('b', rows[n]).textContent}`;
        rows.forEach((b, i) => {
          b.classList.toggle('on', i === n && t < 5);
          b.style.setProperty('--p', clamp(t - i));
          i === n && t < 5 ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
        });
      }, -1, paint);
      art.parentElement.prepend(cap);
      rows.forEach((b, i) => b.addEventListener('click', () => play.jump(i)));
    }
  }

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

  // Contact form. data-endpoint is the FormSubmit address that emails each request;
  // if it is ever left empty, submitting opens a pre-filled email instead.
  const form = $('.ask');
  if (form) {
    const done = $('.done'), btn = $('.btn', form), status = $('.status', form), endpoint = form.dataset.endpoint;
    const req = $$('[required]', form).filter((el, i, all) => all.findIndex(o => o.name === el.name) === i);
    const group = el => form.elements[el.name];
    form.noValidate = true;
    const note = endpoint ? '' : 'This opens your email app with everything filled in.';
    status.textContent = note;

    const type = new URLSearchParams(location.search).get('type');
    $$('[name="Type of project"]', form).forEach(r => { if (r.value === type) r.checked = true; });

    const check = el => {
      const radio = el.type === 'radio';
      const ok = radio ? !!group(el).value : !!el.value.trim() && el.validity.valid;
      const err = document.getElementById(radio ? 'type-err' : el.getAttribute('aria-describedby'));
      err.textContent = ok ? '' : err.dataset.msg;
      if (!radio) el.setAttribute('aria-invalid', !ok);
      return ok;
    };
    let tried = false;
    form.addEventListener('input', e => {
      const el = req.find(r => r.name === e.target.name);
      if (tried && el) check(el);
    });

    const finish = (title, text, rows) => {
      $('h2', done).textContent = title;
      $('.lead', done).textContent = text;
      $('dl', done).replaceChildren(...rows.map(([k, v]) => {
        const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = k; dd.textContent = v; row.append(dt, dd); return row;
      }));
      form.hidden = true; done.hidden = false;
      done.focus({ preventScroll: true });
      scrollTo({ top: done.parentElement.getBoundingClientRect().top + scrollY - 110 });
    };
    $('.btn', done).addEventListener('click', () => { done.hidden = true; form.hidden = false; form.elements.Name.focus(); });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      tried = true; status.textContent = note;
      const bad = req.filter(el => !check(el));
      if (bad.length) { bad[0].focus(); return; }
      const data = new FormData(form);
      if (data.get('_honey')) return;
      const rows = [...data].filter(([k, v]) => k[0] !== '_' && v.trim()).map(([k, v]) => [{ Updates: 'Email list', email: 'Email' }[k] || k, v]);
      const subject = `Project inquiry: ${data.get('Type of project')}`;
      const first = data.get('Name').trim().split(/\s+/)[0];

      const mail = `mailto:info@cedarconstructiongroup.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(rows.map(r => r.join(': ')).join('\r\n'))}`;

      if (!endpoint) {
        location.href = mail;
        finish('One last step', 'Your email app should now be open with these details filled in. Press send there and we’ll have your request.', rows);
        return;
      }
      data.set('_subject', subject);
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const r = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        // FormSubmit can answer 200 without delivering, so trust only its success flag
        const reply = await r.json();
        if (!r.ok || String(reply.success) !== 'true') throw new Error(reply.message || r.status);
        finish(`Thank you, ${first}`, 'Your request is on its way to our team. Here is what you sent.', rows);
        form.reset(); tried = false;
      } catch {
        const a = document.createElement('a');
        a.href = mail; a.textContent = 'send it by email';
        status.replaceChildren('Your request didn’t send. Your details are still here. Please try again, ', a, ', or call (207) 558-8524.');
      }
      btn.disabled = false; btn.textContent = 'Send your request';
    });
  }
})();
