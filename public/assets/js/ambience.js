/* Rai Logistics — truck engine audio.
 *
 * Two recordings supplied by the client, cut to fit the page:
 *
 *   engine-start.mp3  4.2 s  cranks, catches at ~1.4 s, settles into a run
 *   engine-run.mp3    8.0 s  seamless loop of the engine running
 *
 * The loop was cut from the steady middle of a longer "truck passing" take —
 * the pass itself swells and recedes, which on repeat would sound like a
 * different truck going by every eight seconds. Its level was flattened, the
 * tail crossfaded back over the head (seam 0.33 dB, inaudible), and the whole
 * thing gain-matched to the point where the start recording settles, so the
 * handover from one file to the other cannot be heard.
 *
 * Played through Web Audio rather than <audio>: an AudioBufferSourceNode loops
 * sample-accurately where an <audio> loop leaves an MP3 encoder gap, and the
 * crossfade between the two clips needs a real gain ramp on a shared clock.
 *
 * ---- on autoplay -----------------------------------------------------------
 * Audible autoplay on a first visit does not exist any more. Chrome and Edge
 * allow it only once a visitor has built up engagement with the domain, and
 * mobile Safari refuses it outright. So this does the only two things that
 * work: it asks on load, in case this visitor has earned it, and otherwise it
 * starts on the first thing the visitor does — a touch, a key, or a scroll,
 * which on a phone is a touchstart and on desktop Chrome usually satisfies its
 * autoplay policy on its own. In practice that is within a second of landing.
 *
 * That fallback is why the AudioContext is built and the audio decoded UP
 * FRONT, before any gesture. A gesture only grants permission for the length of
 * its own handler, and awaiting a fetch inside that handler spends the
 * permission before resume() is ever reached — Safari in particular then
 * refuses, and the first tap does nothing. Everything slow happens ahead of
 * time; the handler does one synchronous resume() and nothing else.
 *
 * Every trigger is allowed to try, because browsers disagree about which events
 * carry permission — WebKit honours touchend but not pointerdown. Only the
 * first one to find the context actually running starts an engine.
 */

const KEY = 'rai-ambience';

/* Full literal paths, because the standalone build rewrites them to data URIs
   and a minifier would have renamed anything cleverer. */
const SRC_START = '/assets/audio/engine-start.mp3';
const SRC_RUN = '/assets/audio/engine-run.mp3';

const XFADE = 0.6;      // start -> loop handover
const VOLUME = 0.55;
/* MP3 decoding leaves encoder padding at each end of a buffer, and looping just
   inside the edges steps over it. 0.09 rather than a token value because iOS
   decoded these as 4.22 s and 8.06 s against files that are 4.16 s and 8.00 s —
   about 30 ms at each end. The inset has to clear it or the loop ticks. */
const INSET = 0.09;

/* Anything a visitor might plausibly do first. Capture phase, so an event some
   other handler swallows still reaches us. */
/* The ones that fire continuously rather than once per intent. */
const FIREHOSE = new Set(['scroll', 'wheel', 'touchmove', 'pointermove', 'mousemove']);

const TRIGGERS = [
  'pointerdown', 'pointerup', 'touchstart', 'touchend', 'touchmove',
  'mousedown', 'mouseup', 'click', 'keydown', 'wheel', 'scroll',
];

export function initAmbience(button, version = '') {
  if (!button) return;

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  let ctx = null;
  let master = null;
  let ready = null;       // resolves once both buffers are decoded
  let bufStart = null;
  let bufRun = null;
  let live = [];
  let playing = false;
  let lastResume = 0;

  const paint = (on) => {
    button.classList.toggle('on', on);
    button.classList.remove('hint', 'nudge');
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'Turn engine sound off' : 'Turn engine sound on');
  };

  /* Built immediately. Creating a context needs no permission — it simply
     starts suspended when the browser is withholding one, and resume() later
     is what needs the gesture. */
  function boot() {
    if (ctx) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);

    /* Once the build has inlined these, the URL IS the file — appending a
       cache-buster to a data URI would corrupt its base64 tail. */
    const grab = async (url) => {
      const res = await fetch(url.slice(0, 5) === 'data:' ? url : url + version);
      if (!res.ok) throw new Error(`audio ${res.status}`);
      return ctx.decodeAudioData(await res.arrayBuffer());
    };
    ready = Promise.all([grab(SRC_START), grab(SRC_RUN)])
      .then(([a, b]) => { bufStart = a; bufRun = b; });
  }

  /* Schedules the whole performance. Assumes the context is already running —
     the caller is responsible for having resumed it inside a gesture. */
  function schedule() {
    playing = true;
    const t0 = ctx.currentTime + 0.04;

    const s = ctx.createBufferSource();
    s.buffer = bufStart;
    const sg = ctx.createGain();
    s.connect(sg).connect(master);
    s.start(t0);

    const r = ctx.createBufferSource();
    r.buffer = bufRun;
    r.loop = true;
    r.loopStart = INSET;
    r.loopEnd = bufRun.duration - INSET;
    const rg = ctx.createGain();
    r.connect(rg).connect(master);

    /* Hand over before the start clip runs out, not after, so the engine never
       drops to silence between the two files.

       Equal POWER, not equal gain. These are two different recordings, so they
       are uncorrelated: ramping one down linearly while the other comes up
       linearly leaves both at 0.5 in the middle, and two uncorrelated signals
       at half gain sum to half power — an audible hole right at the handover.
       Measured at 53% of the surrounding level before this was a cos/sin pair,
       whose squares sum to 1 at every point; 71% after, which is within a
       decibel of the loop's own engine pulsing. */
    const join = t0 + bufStart.duration - XFADE;
    const N = 64;
    const down = new Float32Array(N);
    const up = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * Math.PI * 0.5;
      down[i] = Math.cos(x);
      up[i] = Math.sin(x);
    }
    sg.gain.value = 1;
    rg.gain.value = 0;
    sg.gain.setValueCurveAtTime(down, join, XFADE);
    rg.gain.setValueCurveAtTime(up, join, XFADE);
    r.start(join, INSET);
    s.stop(join + XFADE + 0.1);

    master.gain.cancelScheduledValues(t0);
    master.gain.setValueAtTime(VOLUME, t0);

    live = [s, r];
  }

  /* One idempotent entry point. Safe to call from anything, any number of
     times: the only thing that starts an engine is getting all the way through
     with `playing` still false.

     No timers and no promise racing. The earlier version awaited resume(),
     which on iOS neither resolves nor rejects when permission is withheld — it
     hangs forever, so the fallback was never armed and the page stayed silent
     with nothing listening. Here resume() is fired and forgotten; whether it
     worked is read off ctx.state, and a statechange listener catches the case
     where the browser grants it a moment later. */
  function tryStart(tag) {
    if (playing) return;
    boot();
    /* Throttle the FIREHOSE events only, never the ones that carry permission.
       This page is scroll-driven, and an unthrottled resume() on every scroll
       would pile up thousands of promises that iOS never settles — but
       throttling on time alone was worse than the leak: a tap fires
       pointerdown, touchstart, pointerup and touchend inside 50 ms, so a time
       window swallowed everything after the first, and the first
       (pointerdown) is precisely the one WebKit does not honour. The tap
       looked like it did nothing. Cheap events wait their turn; real ones
       always get their call. */
    const now = performance.now();
    if (!FIREHOSE.has(tag) || now - lastResume > 250) {
      lastResume = now;
      ctx.resume().catch(() => {});        // fire and forget - never await this
    }
    ready.then(() => {
      /* Re-check both: several events from a single tap land here, and only the
         first one through may start anything. Nothing awaits between the check
         and schedule() setting the flag, so this cannot race. */
      if (playing || ctx.state !== 'running') return;
      schedule();
      paint(true);
      disarm();
    }).catch(() => {});
  }

  function stop() {
    playing = false;
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0.0001, t + 0.4);
    /* Actually stopped, not left running silent — a looping source still costs
       a phone battery, and this page already asks a lot of one. */
    const dying = live;
    live = [];
    setTimeout(() => dying.forEach((n) => { try { n.stop(); } catch { /* already done */ } }), 500);
  }

  const remember = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } };

  button.addEventListener('click', () => {
    if (playing) {
      stop();
      paint(false);
      remember('off');
    } else {
      remember('on');
      tryStart('button');
    }
  });

  paint(false);

  let muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* private mode */ }
  if (muted) return;

  // Decode now, so the first gesture has nothing to wait for.
  boot();

  const onGesture = (e) => {
    // The button speaks for itself; do not race its own click handler.
    if (e && e.target && e.target.closest && e.target.closest('.sndbtn')) return;
    tryStart(e.type);
    /* A desktop visitor scrolling with a wheel gets no permission from it —
       wheel and scroll are excluded from the events that grant one, measured
       rather than assumed — so they could read the whole page in silence
       without knowing there was anything to hear. Once they have scrolled and
       it still is not playing, the speaker pulses a few times to invite the one
       click it needs. Nothing on a phone ever sees this: a touch scroll ends in
       a touchend, which does grant permission, so it is already playing. */
    if (!playing && FIREHOSE.has(e.type)) button.classList.add('nudge');
  };

  function disarm() {
    TRIGGERS.forEach((ev) => window.removeEventListener(ev, onGesture, true));
    ctx.removeEventListener('statechange', onGesture);
  }

  function arm() {
    /* Deliberately broad, and deliberately NOT torn down on the first event.
       Browsers disagree about which events carry permission — WebKit honours
       touchend but not pointerdown — so tearing everything down on whichever
       arrives first burns the one that would have worked. Scroll is in here
       because it is what most visitors do before they touch anything: on a
       phone it begins with a touchstart that qualifies outright, and on desktop
       Chrome a wheel scroll is usually enough to satisfy its autoplay policy.
       Everything stays armed until sound is actually running. */
    TRIGGERS.forEach((ev) => window.addEventListener(ev, onGesture, true));
    // And in case the browser relents on its own a moment later.
    ctx.addEventListener('statechange', onGesture);
    // A quiet nudge on the speaker icon, so the silence looks deliberate.
    button.classList.add('hint');
  }

  arm();
  tryStart('onload');   // ask outright, in case this visitor has already earned it
}
