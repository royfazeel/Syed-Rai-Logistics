/* Rai Logistics — page behaviour: boots the 3D rig, nav, reveals, FAQ. */

/* The version is carried across from this module's own URL. Only the entry
   point had a version in its path, so truck.js and ambience.js kept their old
   URLs and a phone happily served both from cache long after they changed —
   which is why fixes appeared on desktop and not on the phone. Importing them
   dynamically lets the query ride along to the whole graph. */
const V = new URL(import.meta.url).search;
const { initTruck } = await import(`./truck.js${V}`);
const { initAmbience } = await import(`./ambience.js${V}`);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the rig ------------------------------------------------------- */

const canvas = document.getElementById('truck-canvas');
const cards = [...document.querySelectorAll('.eq')];
const dots = [...document.querySelectorAll('.rig-dots button')];
const rig = document.getElementById('rig');

const showEquip = (i) => {
  cards.forEach((c, n) => c.classList.toggle('on', n === i));
  dots.forEach((d, n) => d.classList.toggle('on', n === i));
};

/* The navy stage hands the page back to the cream brand as the act ends. */
const stagePin = document.getElementById('stagePin');
const veil = document.querySelector('.stage-veil');

function onHero(hp, act) {
  /* Nothing is drawn over the act — no headline, no buttons. The only DOM the
     stage carries is the scroll cue, which fades as soon as you start. */
  if (stagePin) stagePin.style.setProperty('--cue', (1 - Math.min(1, hp / 0.1)).toFixed(3));
  if (veil) veil.style.opacity = act === 'hero' ? '1' : '0';
  if (canvas) canvas.style.opacity = act === 'idle' ? '0' : '1';
}

if (canvas) {
  canvas.style.transition = 'opacity .45s linear';
  try {
    const res = initTruck(canvas, { onEquip: showEquip, onProgress: onHero });
    if (!res || !res.ok) throw (res && res.error) || new Error('rig failed to start');
  } catch (err) {
    console.warn('[Rai] WebGL unavailable — showing the equipment cards as a plain list.', err);
    document.body.classList.add('no-webgl');
    canvas.remove();
    // Without the rig nothing drives the card swap, so reveal them all.
    cards.forEach((c) => c.classList.add('on'));
    rig?.classList.add('static');
  }
}

/* Clicking a name jumps the page to that point in the rig's scroll range. */
dots.forEach((dot, i) => {
  dot.addEventListener('click', () => {
    if (!rig || document.body.classList.contains('no-webgl')) return showEquip(i);
    const span = rig.offsetHeight - window.innerHeight;
    const p = dots.length > 1 ? i / (dots.length - 1) : 0;
    window.scrollTo({ top: rig.offsetTop + span * p, behavior: reducedMotion ? 'auto' : 'smooth' });
  });
});

/* ---------- nav ----------------------------------------------------------- */

const nav = document.getElementById('nav');
const navLinks = document.getElementById('navLinks');
const burger = document.getElementById('burger');

const onScroll = () => nav?.classList.toggle('stuck', window.scrollY > 12);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

if (burger && navLinks) {
  burger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  navLinks.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      navLinks.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ---------- reveals ------------------------------------------------------- */

const revealables = document.querySelectorAll('.rv');

if ('IntersectionObserver' in window) {
  let ioWorking = false;
  const io = new IntersectionObserver((entries) => {
    ioWorking = true;
    for (const en of entries) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

  /* Anything already on screen shows immediately — waiting on a callback to
     reveal above-the-fold content just makes the page flash. */
  const sweep = () => {
    revealables.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) { el.classList.add('in'); io.unobserve(el); }
    });
  };
  sweep();
  revealables.forEach((el) => { if (!el.classList.contains('in')) io.observe(el); });

  let queued = false;
  window.addEventListener('scroll', () => {
    if (ioWorking || queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; sweep(); });
  }, { passive: true });
  setTimeout(() => { if (!ioWorking) sweep(); }, 1200);
} else {
  revealables.forEach((el) => el.classList.add('in'));
}

/* ---------- services showcase --------------------------------------------- */
/* Rotates on its own so the previews are seen at all, but the first click hands
   control over for good — an auto-advance that fights the reader is worse than
   no auto-advance. */

const svc = document.getElementById('svc');

if (svc) {
  const tabs = [...svc.querySelectorAll('.svc-tab')];
  const panels = [...svc.querySelectorAll('.svc-panel')];
  let held = reducedMotion;
  let timer = 0;

  const show = (i) => {
    tabs.forEach((t, n) => {
      const on = n === i;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
    panels.forEach((pn, n) => {
      const on = n === i;
      pn.hidden = !on;
      /* Retrigger the entry animation: removing and re-adding in the same frame
         is a no-op, so the class has to come off before the reflow. */
      pn.classList.remove('on');
      if (on) { void pn.offsetWidth; pn.classList.add('on'); }
    });
  };

  const current = () => tabs.findIndex((t) => t.classList.contains('on'));

  const stop = () => {
    held = true;
    svc.classList.add('is-held');
    clearInterval(timer);
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => { stop(); show(i); });
    tab.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1
                 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      stop();
      const n = (i + step + tabs.length) % tabs.length;
      show(n);
      tabs[n].focus();
    });
  });

  /* Only rotate while it is actually on screen — advancing through six panels
     nobody is looking at just means they all get missed. */
  if (!held && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        clearInterval(timer);
        if (en.isIntersecting && !held) {
          timer = setInterval(() => show((current() + 1) % tabs.length), 7000);
        }
      }
    }, { threshold: 0.35 });
    io.observe(svc);
  }
}

/* ---------- reviews slider ------------------------------------------------ */
/* The scrolling itself is CSS. This only drives the buttons, keeps the rail in
   sync, and nudges it along until someone takes over. */

const revTrack = document.getElementById('revTrack');

if (revTrack) {
  const thumb = document.getElementById('revThumb');
  const prev = document.getElementById('revPrev');
  const next = document.getElementById('revNext');
  const card = revTrack.querySelector('.rev-card');
  let held = reducedMotion;
  let timer = 0;

  /* One card plus the gap, measured rather than assumed — the card width is a
     clamp() and the gap changes at the mobile breakpoint. */
  const step = () => {
    if (!card) return revTrack.clientWidth;
    const gap = parseFloat(getComputedStyle(revTrack).columnGap) || 0;
    return card.getBoundingClientRect().width + gap;
  };

  const sync = () => {
    const max = revTrack.scrollWidth - revTrack.clientWidth;
    const frac = revTrack.clientWidth / revTrack.scrollWidth;
    if (thumb) {
      thumb.style.width = `${Math.min(1, frac) * 100}%`;
      thumb.style.left = `${(revTrack.scrollLeft / revTrack.scrollWidth) * 100}%`;
    }
    /* A 1px slack: sub-pixel scroll widths otherwise leave "next" live at the
       end of the track with nothing left to scroll to. */
    if (prev) prev.disabled = revTrack.scrollLeft <= 2;
    if (next) next.disabled = revTrack.scrollLeft >= max - 2;
  };

  const go = (dir) => revTrack.scrollBy({ left: dir * step(), behavior: reducedMotion ? 'auto' : 'smooth' });

  const stop = () => { held = true; clearInterval(timer); };

  prev?.addEventListener('click', () => { stop(); go(-1); });
  next?.addEventListener('click', () => { stop(); go(1); });
  revTrack.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  ['pointerdown', 'wheel', 'keydown'].forEach((ev) =>
    revTrack.addEventListener(ev, stop, { passive: true })
  );

  sync();

  /* Advance only while it is on screen, and wrap at the end rather than sitting
     against the stop. */
  if (!held && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        clearInterval(timer);
        if (en.isIntersecting && !held) {
          timer = setInterval(() => {
            const max = revTrack.scrollWidth - revTrack.clientWidth;
            if (revTrack.scrollLeft >= max - 1) revTrack.scrollTo({ left: 0, behavior: 'smooth' });
            else go(1);
          }, 5200);
        }
      }
    }, { threshold: 0.3 });
    io.observe(revTrack);
  }
}

/* ---------- truck engine audio -------------------------------------------- */
/* The version rides along so the two mp3s bust cache with everything else. */
initAmbience(document.getElementById('sndBtn'), V);

/* ---------- FAQ: one open at a time --------------------------------------- */

const qa = document.querySelectorAll('.qa');
qa.forEach((item) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    qa.forEach((other) => { if (other !== item) other.open = false; });
  });
});
