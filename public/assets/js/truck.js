/* ==========================================================================
   Rai Logistics — the truck
   --------------------------------------------------------------------------
   One procedural tractor whose configuration is scrubbed by scroll through all
   five equipment types Rai dispatches:

     DRY VAN     enclosed 53' trailer
     REEFER      the same trailer with a reefer unit on the nose
     FLATBED     walls and roof drop away, leaving the deck and headboard
     BOX TRUCK   sleeper retracts, wheelbase shortens, the box sits on the frame
     POWER ONLY  the trailer is gone; the tractor stands alone

   These really are one vehicle in five configurations, which is why nothing
   here cross-fades between separate models — every part just moves, scales or
   retracts. Each equipment type is a row of numbers in EQUIP below; the frame
   loop interpolates between two rows and pushes the result onto the parts.
   ========================================================================== */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/* Brand, straight off the live site. */
const ORANGE = 0xf2803f;
const INK    = 0x14181f;
const SHELL  = 0xdfe1e2;   // trailer skin — not pure white, which clips
const STEEL  = 0x9aa2ad;

/* --------------------------------------------------------------------------
   The five configurations. Every value is interpolated, so intermediate scroll
   positions are valid frames rather than snapping between presets.
   -------------------------------------------------------------------------- */
export const EQUIP = [
  { id: 'dry-van', name: 'Dry Vans', rate: '5%',
    blurb: 'Expert dispatch for dry van carriers with access to high-paying freight.',
    trailer: 1, len: 27, walls: 1, roof: 1, reefer: 0, bogie: 1, gear: 1,
    sleeper: 1, wheelbase: 1, deckPlate: 0, rails: 0.78,
    camAng: 0.52, camDist: 62, camY: 13, lookX: 2,  lookY: 4.0 },

  { id: 'reefer', name: 'Reefers', rate: '5%',
    blurb: 'Temperature-controlled freight with time-sensitive load expertise.',
    trailer: 1, len: 27, walls: 1, roof: 1, reefer: 1, bogie: 1, gear: 1,
    sleeper: 1, wheelbase: 1, deckPlate: 0, rails: 0.78,
    camAng: 0.80, camDist: 44, camY: 10, lookX: -5, lookY: 5.2 },

  { id: 'flatbed', name: 'Flatbeds', rate: '5%',
    blurb: 'Dedicated dispatching for flatbed operators with specialized load matching.',
    trailer: 1, len: 27, walls: 0, roof: 0, reefer: 0, bogie: 1, gear: 1,
    sleeper: 1, wheelbase: 1, deckPlate: 1, rails: 0.78,
    camAng: 0.44, camDist: 58, camY: 6.5, lookX: 0, lookY: 3.0 },

  { id: 'box-truck', name: 'Box Trucks', rate: '7%',
    blurb: 'Specialized dispatch for box truck operations, from local deliveries to long-haul routes.',
    trailer: 1, len: 11.5, walls: 1, roof: 1, reefer: 0, bogie: 0, gear: 0,
    sleeper: 0, wheelbase: 0.42, deckPlate: 0, rails: 1,
    camAng: 0.88, camDist: 40, camY: 9.5, lookX: 1, lookY: 4.2 },

  { id: 'power-only', name: 'Power Only', rate: '6%',
    blurb: 'Drop-and-hook dispatch with access to dedicated trailer pools.',
    trailer: 0, len: 27, walls: 1, roof: 1, reefer: 0, bogie: 1, gear: 1,
    sleeper: 1, wheelbase: 1, deckPlate: 0, rails: 0.62,
    camAng: 1.02, camDist: 33, camY: 7.0, lookX: 6, lookY: 3.8 },
];

const FIELDS = ['trailer', 'len', 'walls', 'roof', 'reefer', 'bogie', 'gear', 'sleeper', 'wheelbase', 'deckPlate', 'rails',
  'camAng', 'camDist', 'camY', 'lookX', 'lookY'];


/* --------------------------------------------------------------------------
   Act one: the hero. One continuous shot, scrubbed by scroll through #heroStage.
     DRIVE   the rig runs down the road, right to left
     SWING   the camera arcs around behind the trailer
     LOAD    the load builds and the suspension squats
     CRASH   the rear doors blow open
     BURST   freight comes at the camera
     FORM    it gathers into the Rai Logistics mark and turns a full 360
     SOLID   the mark sets, and the headline arrives with it
   -------------------------------------------------------------------------- */
const H = {
  driveEnd:   0.20,   // rig has arrived and settled
  swingEnd:   0.38,   // camera is directly behind the trailer
  braceEnd:   0.47,   // it loads up and squats
  impactEnd:  0.54,   // doors blow open — the trigger
  shatterEnd: 0.71,   // the whole rig has come apart
  formEnd:    0.87,   // debris has gathered into the wordmark
  spinEnd:    0.95,   // 360 done, scaled into place
};


/* --------------------------------------------------------------------------
   Section looks. Every section past the hero act gets the strand field in a
   different state — tight and racing, splayed and slow, twisted into a vortex —
   with the camera moved to match. The frame eases between whichever two own the
   viewport, so scrolling the page morphs one look into the next rather than
   cutting between backdrops.

   cx/cy/cz is the camera's offset from lx/ly/lz, the point it looks at.
   -------------------------------------------------------------------------- */
const LOOK_KEYS = ['cx', 'cy', 'cz', 'lx', 'ly', 'lz', 'fov'];

const LOOKS = {
  /* hero and rig place their own cameras; these entries exist so the eased
     state has somewhere sane to start and return to. */
  hero:     { cx: 34, cy: 10, cz: 30, lx: 2, ly: 3.6, lz: 0, fov: 34 },
  rig:      { cx: 34, cy: 10, cz: 30, lx: 2, ly: 3.6, lz: 0, fov: 34 },

  /* Each content section frames the rig from a different angle, so scrolling
     the page walks around the truck instead of staring at one still. */
  desk:     { cx: 33, cy: 10, cz: 29, lx: 2,  ly: 3.5, lz: 0, fov: 34 },  // 3/4 front
  services: { cx: 46, cy: 8,  cz: 40, lx: -6, ly: 3.6, lz: 0, fov: 31 },  // long side-on
  process:  { cx: 26, cy: 4,  cz: 32, lx: 4,  ly: 3.2, lz: 0, fov: 37 },  // low and close
  pricing:  { cx: 40, cy: 24, cz: 33, lx: -4, ly: 3.0, lz: 0, fov: 30 },  // high, looking down
  reviews:  { cx: -32, cy: 9, cz: 36, lx: -8, ly: 3.6, lz: 0, fov: 34 },  // from behind
  faq:      { cx: 52, cy: 13, cz: 18, lx: 0,  ly: 3.6, lz: 0, fov: 27 },  // far, compressed
  cta:      { cx: 23, cy: 6,  cz: 23, lx: 5,  ly: 3.4, lz: 0, fov: 40 },  // close 3/4
};


/* Explicit camera positions rather than an orbit angle: this act has to get
   BEHIND the trailer, which an angle-and-distance orbit around the origin
   cannot express. */
const HERO_KEYS = [
  { p: 0.00, cam: [ 32, 15,  56], look: [  2, 4.0, 0], fov: 34 },
  { p: 0.20, cam: [ 18,  9,  40], look: [ -6, 4.0, 0], fov: 34 },
  { p: 0.38, cam: [-46, 10,  20], look: [-24, 5.0, 0], fov: 38 },
  { p: 0.47, cam: [-44,  7.0, 6], look: [-26, 4.8, 0], fov: 42 },
  { p: 0.54, cam: [-40,  6.4, 4], look: [-26, 4.8, 0], fov: 50 },   // impact, punched in
  { p: 0.71, cam: [-56,  8.0,12], look: [-30, 6.0, 0], fov: 54 },   // pulling back through the debris
  { p: 0.87, cam: [-64,  6.5,18], look: [-36, 6.4, 0], fov: 44 },
  { p: 1.00, cam: [-66,  6.4,20], look: [-37, 6.4, 0], fov: 40 },
];

function sampleHero(p) {
  let i = 0;
  while (i < HERO_KEYS.length - 2 && p > HERO_KEYS[i + 1].p) i++;
  const a = HERO_KEYS[i], b = HERO_KEYS[i + 1];
  const t = smooth(clamp((p - a.p) / (b.p - a.p), 0, 1));
  return {
    cam: [lerp(a.cam[0], b.cam[0], t), lerp(a.cam[1], b.cam[1], t), lerp(a.cam[2], b.cam[2], t)],
    look: [lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t)],
    fov: lerp(a.fov, b.fov, t),
  };
}

/* Where the mark assembles. Offset along the final camera's RIGHT vector so it
   lands beside the headline rather than on top of it. */
const MARK_AT = [-37, 6.4, 0];   // where the wordmark assembles

/* -------------------------------------------------------------------------- */

export function initTruck(canvas, opts = {}) {
  const onEquip = opts.onEquip || (() => {});
  const onProgress = opts.onProgress || (() => {});
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const viewW = () => document.documentElement.clientWidth || window.innerWidth;
  const viewH = () => window.innerHeight;
  const isMobileView = () => viewW() < 820;
  /* Decided once at boot, not per call: a phone was rendering 210 generated
     trees with leaf geometry, a bloom pass and a 2x pixel ratio, which is what
     the lag was. Everything below scales off this one flag. */
  const LOW = isMobileView() || (navigator.hardwareConcurrency || 8) <= 4;
  const DPR_CAP = LOW ? 1.4 : 2;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    return { ok: false, error: err };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.setSize(viewW(), viewH());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  /* Haze tuned to the horizon colour so the tarmac dissolves into the sky
     instead of ending on a hard edge. */
  scene.fog = new THREE.FogExp2(0x0b1524, 0.0036);
  const camera = new THREE.PerspectiveCamera(34, viewW() / viewH(), 0.5, 500);

  /* Procedural studio reflections — no HDR file to ship. */
  const pmrem = new THREE.PMREMGenerator(renderer);

  /* ---- lighting: bright studio, because the page ground is cream -------- */
  const key = new THREE.DirectionalLight(0xfff6ec, 2.6);
  key.position.set(24, 30, 20);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 1.0);
  fill.position.set(-22, 14, -16);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd9b8, 1.3);
  rim.position.set(-14, 8, 26);
  scene.add(rim);
  /* Retinted from a daylight white to the night sky. It was this, not a missing
     light, that made the verge read wrong — bright bounce on a near-black mix. */
  scene.add(new THREE.HemisphereLight(0x35507d, 0x1a2418, 0.9));

  /* ---- materials -------------------------------------------------------- */
  const mCab = new THREE.MeshPhysicalMaterial({
    color: ORANGE, metalness: 0.15, roughness: 0.22,
    clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.5,
  });
  const mShell = new THREE.MeshPhysicalMaterial({
    color: SHELL, metalness: 0.1, roughness: 0.5, clearcoat: 0.25, envMapIntensity: 1.0,
  });
  const mInk = new THREE.MeshStandardMaterial({ color: INK, metalness: 0.5, roughness: 0.55, envMapIntensity: 0.6 });
  const mSteel = new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.92, roughness: 0.28, envMapIntensity: 1.1 });
  /* Roughness 0.12 was a perfect mirror, and a perfect mirror under a night sky
     is simply black — the chrome all read as dark posts. Broadening the
     specular lobe lets the key light actually land on it, which is what chrome
     does on a real truck at night. */
  const mChrome = new THREE.MeshStandardMaterial({ color: 0xe4e8ee, metalness: 1, roughness: 0.24, envMapIntensity: 1.7 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: 0x2a3a4a, metalness: 0.0, roughness: 0.04, ior: 1.52,
    transmission: 0.82, thickness: 0.25, transparent: true, opacity: 1.0,
    envMapIntensity: 1.5,
  });
  const mTire = new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.0, roughness: 0.85 });
  /* Lamps stay ordinary. An earlier pass pushed these to emissive 6.5 so they
     would bloom, which lit a halo around the whole rig — the truck itself is
     meant to read as solid metal, not as a light source. */
  const mLight = new THREE.MeshStandardMaterial({
    color: 0xffe9c4, emissive: 0xffcf8a, emissiveIntensity: 0.9, roughness: 0.3,
  });
  const mTail = new THREE.MeshStandardMaterial({
    color: 0xff5a4a, emissive: 0xff2a1a, emissiveIntensity: 0.9, roughness: 0.35,
  });

  /* Bloom exists for ONE thing here: the light filaments streaking past (and the
     mark, when it lights up). Everything else must stay under the cut. */
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  composer.setSize(viewW(), viewH());
  composer.addPass(new RenderPass(scene, camera));
  /* Threshold above 1 on purpose. With a composer the bloom pass runs on the RAW
     HDR render — OutputPass tone-maps afterwards — so a white trailer under a
     2.6-intensity key already sits around 1.5-1.7, well over any "normal"
     0.3-0.9 threshold. The cut has to clear what lit paint reaches so only the
     filaments, which are authored at 3.5+, bleed. */
  const bloom = new UnrealBloomPass(new THREE.Vector2(viewW(), viewH()), 0.7, 0.45, 2.1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const truck = new THREE.Group();
  scene.add(truck);

  /* Scratch object for composing instance matrices. */
  const dummy = new THREE.Object3D();

  /* Declared up here, not beside the frame loop: apply() writes to these and
     runs during setup, which would hit the temporal dead zone of a later
     declaration. SPEED is road speed in world units per second — wheel spin,
     road scroll and the speed streaks all derive from it, so they agree with
     each other instead of drifting apart. */
  const SPEED = 26;
  let uTime = 0;
  let trailerDrop = 0;

  const box = (w, h, d, r = 0.12, m = mShell) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
  const put = (mesh, x, y, z = 0) => { mesh.position.set(x, y, z); return mesh; };

  /* ---- wheels -----------------------------------------------------------
     The single biggest thing separating this from a toy was the wheels: 26-sided
     tyres read as faceted polygons, and box "spokes" are not what a truck wheel
     looks like. These are polished aluminium discs with a ring of lug holes and
     a deep centre bore, which is what is actually bolted to a class-8 rig. */

  /* A lathed tyre profile, so the sidewall bulges and the tread has a shoulder
     instead of the whole thing being a flat-sided can. */
  const tireProfile = [];
  {
    const R = 1.45, W = 0.34;           // radius, half-width
    const pts = [
      [0.86, -W * 0.55], [1.00, -W * 0.86], [1.18, -W * 1.0],
      [1.36, -W * 0.96], [R, -W * 0.78],                       // shoulder
      [R, W * 0.78], [1.36, W * 0.96], [1.18, W * 1.0],
      [1.00, W * 0.86], [0.86, W * 0.55],
    ];
    pts.forEach(([r, y]) => tireProfile.push(new THREE.Vector2(r, y)));
  }
  const tireGeo = new THREE.LatheGeometry(tireProfile, 56);
  /* Lathe revolves around Y. One quarter-turn about X puts that axis on Z,
     which is the axis the wheels spin on. */
  tireGeo.rotateX(Math.PI / 2);

  const rimGeo = new THREE.CylinderGeometry(0.86, 0.86, 0.5, 40);
  const dishGeo = new THREE.CylinderGeometry(0.87, 0.80, 0.06, 40);
  const boreGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.56, 24);
  const lugGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.1, 10);

  const mRubber = new THREE.MeshStandardMaterial({
    color: 0x16181d, metalness: 0.0, roughness: 0.94, envMapIntensity: 0.35,
  });

  /* Tread. A smooth black donut is fine at a distance and obviously wrong up
     close, which is where the camera ends up during the act. Painted onto a
     thin ring sitting just proud of the tyre rather than onto the tyre itself:
     the lathe's V runs across the whole profile, sidewall included, so there is
     no clean way to confine a pattern to the contact patch. */
  const treadCv = document.createElement('canvas');
  treadCv.width = 32; treadCv.height = 32;
  const trx = treadCv.getContext('2d');
  trx.fillStyle = '#1a1d23'; trx.fillRect(0, 0, 32, 32);
  trx.fillStyle = '#0b0d10';
  for (let i = 0; i < 4; i++) trx.fillRect(i * 8, 0, 3, 32);   // lateral grooves
  trx.fillRect(0, 10, 32, 2);                                  // circumferential
  trx.fillRect(0, 20, 32, 2);
  const treadTex = new THREE.CanvasTexture(treadCv);
  treadTex.wrapS = treadTex.wrapT = THREE.RepeatWrapping;
  treadTex.repeat.set(42, 1);
  treadTex.colorSpace = THREE.SRGBColorSpace;
  treadTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const mTread = new THREE.MeshStandardMaterial({
    map: treadTex, color: 0xffffff, metalness: 0, roughness: 0.96, envMapIntensity: 0.3,
  });
  const treadGeo = new THREE.CylinderGeometry(1.462, 1.462, 0.53, 56, 1, true);
  treadGeo.rotateX(Math.PI / 2);
  const mAlloy = new THREE.MeshPhysicalMaterial({
    color: 0xc9cfd6, metalness: 1.0, roughness: 0.19,
    clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 1.35,
  });

  /* Every wheel is collected so the frame loop can spin it. A truck whose
     wheels are frozen reads as a model on a turntable, not a truck. */
  const wheels = [];

  function wheel(dual = false) {
    const g = new THREE.Group();
    const add = (z, outer) => {
      const spin = new THREE.Group();

      const t = new THREE.Mesh(tireGeo, mRubber);
      spin.add(t);
      spin.add(new THREE.Mesh(treadGeo, mTread));

      const r = new THREE.Mesh(rimGeo, mAlloy);
      r.rotation.x = Math.PI / 2;
      spin.add(r);

      /* Only the outward-facing wheel of a dual gets a finished face — the
         inner one is never seen, and drawing it twice is wasted geometry. */
      if (outer) {
        const d = new THREE.Mesh(dishGeo, mAlloy);
        d.rotation.x = Math.PI / 2;
        d.position.z = 0.26;
        spin.add(d);

        const bore = new THREE.Mesh(boreGeo, mSteel);
        bore.rotation.x = Math.PI / 2;
        bore.position.z = 0.06;
        spin.add(bore);

        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const lug = new THREE.Mesh(lugGeo, mSteel);
          lug.rotation.x = Math.PI / 2;
          lug.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.3);
          spin.add(lug);
        }
      }

      spin.position.z = z;
      g.add(spin);
      wheels.push(spin);
    };
    add(0, true);
    if (dual) add(-0.7, false);
    return g;
  }

  const axle = (x, z, dual, flap = false) => {
    const g = new THREE.Group();
    const L = wheel(dual); L.position.set(0, 0, z); g.add(L);
    const R = wheel(dual); R.position.set(0, 0, -z); R.scale.z = -1; g.add(R);
    if (flap) {
      const f = box(0.12, 1.6, 3.5, 0.05, mInk);
      f.position.set(-2.2, -0.55, 0);
      g.add(f);
    }
    g.position.set(x, 1.47, 0);   // tread ring is r=1.462; this keeps it just clear
    return g;
  };

  /* ---- tractor ---------------------------------------------------------- */
  const tractor = new THREE.Group();
  truck.add(tractor);

  /* Frame rails live in a group pivoted at the front so their LENGTH is part of
     the configuration: long under a box body, cut short on a bobtail where an
     unloaded overhang is the first thing that looks wrong. */
  const rails = new THREE.Group();
  rails.position.set(10, 1.75, 0);
  [1.35, -1.35].forEach((z) => {
    const r = box(16, 0.5, 0.35, 0.06, mInk);
    r.geometry.translate(-8, 0, 0);
    r.position.z = z;
    rails.add(r);
  });
  tractor.add(rails);

  // hood, grille, bumper
  const hood = box(4.6, 1.9, 3.05, 0.4, mCab);
  tractor.add(put(hood, 8.0, 3.1));
  /* Front end. The grille, lamps and visor are the parts a driver actually
     recognises a truck by — a plain chrome slab reads as a toy. */
  tractor.add(put(box(0.3, 1.75, 2.8, 0.14, mInk), 10.32, 3.05));      // grille recess
  for (let i = 0; i < 7; i++) {
    tractor.add(put(box(0.16, 0.13, 2.62, 0.05, mChrome), 10.45, 2.35 + i * 0.24));
  }
  tractor.add(put(box(0.18, 1.85, 0.16, 0.05, mChrome), 10.45, 3.05, 1.36));  // grille surround
  tractor.add(put(box(0.18, 1.85, 0.16, 0.05, mChrome), 10.45, 3.05, -1.36));

  tractor.add(put(box(0.9, 0.85, 3.15, 0.2, mChrome), 10.5, 1.9));      // bumper
  tractor.add(put(box(0.3, 0.34, 0.34, 0.1, mInk), 10.62, 1.62, 0));    // plate

  [1.12, -1.12].forEach((z) => {                                        // headlamp units
    tractor.add(put(box(0.34, 0.56, 0.78, 0.12, mChrome), 10.36, 2.32, z));
    tractor.add(put(box(0.16, 0.42, 0.62, 0.09, mLight), 10.5, 2.32, z));
  });

  tractor.add(put(box(1.0, 0.14, 3.15, 0.06, mCab), 6.55, 6.02));       // sun visor
  tractor.add(put(box(3.3, 0.06, 0.06, 0.02, mInk), 5.05, 4.0, 1.61));  // door shutline
  tractor.add(put(box(3.3, 0.06, 0.06, 0.02, mInk), 5.05, 4.0, -1.61));
  tractor.add(put(box(0.34, 0.1, 0.1, 0.03, mChrome), 3.7, 4.35, 1.63)); // door handles
  tractor.add(put(box(0.34, 0.1, 0.1, 0.03, mChrome), 3.7, 4.35, -1.63));

  /* ---- cab: a real greenhouse, not glass painted onto a block --------------
     The windows used to be panes laid on the surface of one solid box, so what
     you saw "through" them was the orange bodywork directly behind — which is
     exactly why they read as brown panels instead of glass.

     The cab is now a body, a roof cap and four corner posts with genuine
     openings between them, and behind the glass sits a hollow cabin drawn
     inside-out, so there is real depth and something truck-shaped to look at. */
  const BELT = 4.30;    // where bodywork stops and the glazing starts
  const ROOFY = 5.61;   // where the glazing stops and the roof cap starts
  const GH = ROOFY - BELT;
  const GHY = (BELT + ROOFY) / 2;

  tractor.add(put(box(3.5, BELT - 2.25, 3.2, 0.3, mCab), 5.0, (2.25 + BELT) / 2));
  tractor.add(put(box(3.5, 5.95 - ROOFY, 3.2, 0.22, mCab), 5.0, (ROOFY + 5.95) / 2));

  /* Corner posts. Without them the roof floats and the openings have no frame. */
  [[6.66, 1.5], [6.66, -1.5], [3.34, 1.5], [3.34, -1.5]].forEach(([x, z]) => {
    tractor.add(put(box(0.2, GH, 0.22, 0.05, mCab), x, GHY, z));
  });

  /* BackSide: the near walls are culled, so looking in through the glass shows
     the cabin's far wall, floor and headliner rather than the outside of yet
     another box. */
  const mCabin = new THREE.MeshStandardMaterial({
    color: 0x171b22, roughness: 0.9, metalness: 0.04, side: THREE.BackSide,
  });
  tractor.add(put(box(3.3, 2.4, 3.02, 0.06, mCabin), 5.0, 4.35));

  /* Dash, seats and a wheel — enough to read as an occupied cab at this range. */
  const mTrim = new THREE.MeshStandardMaterial({ color: 0x252b33, roughness: 0.82 });
  tractor.add(put(box(0.5, 0.42, 2.9, 0.08, mTrim), 6.32, BELT));
  [0.78, -0.78].forEach((z) => {
    tractor.add(put(box(0.62, 0.5, 0.7, 0.12, mTrim), 5.15, 4.08, z));   // squab
    tractor.add(put(box(0.2, 0.95, 0.68, 0.1, mTrim), 4.78, 4.5, z));    // backrest
  });
  const swheel = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.05, 8, 20), mTrim);
  swheel.rotation.set(0, 0, Math.PI / 2 - 0.32);
  tractor.add(put(swheel, 6.02, 4.6, 0.78));   // US cabs are left-hand drive

  // glazing, sitting just outside the openings
  tractor.add(put(box(0.1, GH - 0.08, 2.98, 0.04, mGlass), 6.70, GHY));
  [1.58, -1.58].forEach((z) => {
    tractor.add(put(box(3.1, GH - 0.08, 0.1, 0.04, mGlass), 5.0, GHY, z));
  });

  /* Fenders over the steer tyres. The first attempt was a torus, which is a
     wire hoop — 0.2 deep, body-coloured, against a body-coloured hood, so it
     may as well not have been there. A fender is a curved PANEL, so this is an
     open half-cylinder shell swept over the tyre.

     The orientation is worth writing down because it is easy to get backwards:
     three's cylinder puts theta 0 at +Z, and rotateX(PI/2) maps +Z to -Y, so
     the top of the arch is theta = PI and the upper half runs PI/2 -> 3PI/2. */
  const fenGeo = new THREE.CylinderGeometry(1.78, 1.78, 1.02, 30, 1, true, Math.PI / 2, Math.PI);
  fenGeo.rotateX(Math.PI / 2);
  const fenLipGeo = new THREE.TorusGeometry(1.78, 0.055, 6, 26, Math.PI);

  /* Tandem guards. An arch per axle does not work back here: at radius 1.7 and
     only 2.0 apart, two of them intersect each other and slice straight across
     the tyres. Real tandems carry ONE guard spanning both axles for exactly
     that geometric reason, so that is what this builds.

     Centred on the middle of the dual PAIR, not the axle centreline — the two
     tyres sit inboard and outboard of that line, not on it. */
  const tandemGuard = (group, xA, xB, mat) => {
    const mid = (xA + xB) / 2;
    const len = Math.abs(xA - xB) + 3.2;
    [1.26, -1.26].forEach((z) => {
      group.add(put(box(len, 0.16, 1.68, 0.07, mat), mid, 3.06, z));
      // chrome trim down the outboard edge, so the key light catches it
      group.add(put(box(len - 0.2, 0.09, 0.09, 0.04, mChrome), mid, 3.12, z + (z > 0 ? 0.84 : -0.84)));
    });
  };
  /* An open shell has no back face, so from underneath the fender would vanish. */
  const mFender = mCab.clone();
  mFender.side = THREE.DoubleSide;

  [1.75, -1.75].forEach((z) => {
    const fen = new THREE.Mesh(fenGeo, mFender);
    tractor.add(put(fen, 8.6, 1.45, z));

    /* A rolled lip down each edge. It is what stops a curved sheet reading as a
       flat shadow, and it catches the key light along the whole arch. */
    [0.52, -0.52].forEach((dz) => {
      const lip = new THREE.Mesh(fenLipGeo, mChrome);
      tractor.add(put(lip, 8.6, 1.45, z + dz));
    });
  });

  // sleeper + roof fairing (both retract for the box-truck configuration)
  const sleeper = new THREE.Group();
  const sleeperBox = box(1, 3.6, 3.2, 0.35, mCab);
  sleeperBox.position.set(-0.5, 0, 0);   // pivot at the cab's back face
  sleeper.add(sleeperBox);
  sleeper.position.set(3.25, 4.15, 0);
  tractor.add(sleeper);

  const fairing = new THREE.Group();
  const fairingBox = box(1, 1.0, 2.95, 0.42, mCab);
  fairingBox.position.set(-0.5, 0, 0);
  fairing.add(fairingBox);
  fairing.position.set(6.6, 6.35, 0);
  tractor.add(fairing);

  // fuel tanks, stacks, fifth wheel
  const tankGeo = new THREE.CylinderGeometry(0.72, 0.72, 2.6, 20);
  [1.75, -1.75].forEach((z) => {
    const t = new THREE.Mesh(tankGeo, mChrome);
    t.rotation.z = Math.PI / 2;
    tractor.add(put(t, 4.6, 1.75, z));
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 4.6, 12), mChrome);
    tractor.add(put(s, 3.3, 4.6, z * 0.92));
  });
  tractor.add(put(box(2.6, 0.28, 2.4, 0.1, mInk), 1.1, 2.15));

  /* ---- the details a truck is actually recognised by ---------------------
     Everything below is small, and all of it matters more than another panel:
     at night the shape of a rig is read off its lamps and its chrome, not its
     bodywork. Kept under the bloom threshold on purpose — these are lamps seen
     from the side, not headlights pointed at the lens. */

  const mAmber = new THREE.MeshStandardMaterial({
    color: 0xffb45a, emissive: 0xff8a1e, emissiveIntensity: 1.5,
    roughness: 0.32, metalness: 0.0,
  });
  const mMirror = new THREE.MeshStandardMaterial({
    color: 0xaebccd, metalness: 1.0, roughness: 0.06, envMapIntensity: 1.6,
  });

  /* Five clearance lamps across the roof line. This is the single most
     recognisable thing about a US conventional after dark. */
  const markerGeo = new THREE.SphereGeometry(0.085, 12, 8);
  [-0.62, -0.31, 0, 0.31, 0.62].forEach((z) => {
    const m = new THREE.Mesh(markerGeo, mAmber);
    m.scale.set(0.8, 0.7, 1);
    tractor.add(put(m, 6.52, 6.12, z));
  });
  /* Cab corner markers, up where the roof meets the side. */
  [1.5, -1.5].forEach((z) => {
    const m = new THREE.Mesh(markerGeo, mAmber);
    tractor.add(put(m, 6.35, 5.9, z));
  });

  /* Mirrors: an arm and a head, plus the little convex spot mirror below it.
     A flat black slab beside the door was reading as a missing part. */
  [1.9, -1.9].forEach((z) => {
    const armT = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 10), mChrome);
    tractor.add(put(armT, 6.52, 5.05, z));
    const armX = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), mChrome);
    armX.rotation.x = Math.PI / 2;
    tractor.add(put(armX, 6.52, 5.9, z * 0.9));
    tractor.add(put(box(0.1, 1.25, 0.34, 0.06, mInk), 6.6, 5.05, z));      // housing
    tractor.add(put(box(0.04, 1.1, 0.26, 0.03, mMirror), 6.66, 5.05, z));  // glass
    tractor.add(put(box(0.09, 0.34, 0.3, 0.05, mInk), 6.6, 4.18, z));      // spot mirror
    tractor.add(put(box(0.04, 0.26, 0.22, 0.02, mMirror), 6.66, 4.18, z));
  });

  /* Air cleaners — the fat chrome canisters standing either side of the cab.
     The stacks behind them are thin; without these the profile looks bare. */
  [1.82, -1.82].forEach((z) => {
    const ac = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.5, 20), mSteel);
    tractor.add(put(ac, 6.75, 3.95, z));
    // strap bands, which is what stops a chrome tube reading as a plain cylinder
    [3.2, 4.7].forEach((y) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.1, 20), mChrome);
      tractor.add(put(band, 6.75, y, z));
    });
  });

  /* Heat shields on the stacks — a bare pipe reads as scaffolding. */
  [1.61, -1.61].forEach((z) => {
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 2.0, 14, 1, true), mSteel);
    tractor.add(put(sh, 3.3, 3.7, z));
  });

  /* Cab steps, tucked under the door above the fuel tank. */
  [1.72, -1.72].forEach((z) => {
    [2.72, 2.18].forEach((y, i) => {
      tractor.add(put(box(0.62, 0.07, 0.5 + i * 0.06, 0.02, mSteel), 5.35, y, z));
    });
  });

  /* Bumper tow hooks and the valance under it. */
  tractor.add(put(box(0.55, 0.4, 3.0, 0.08, mInk), 10.42, 1.4));
  [0.62, -0.62].forEach((z) => {
    tractor.add(put(box(0.4, 0.16, 0.16, 0.05, mSteel), 10.72, 1.72, z));
  });

  const steer = axle(8.6, 1.75, false);
  tractor.add(steer);
  const drive = new THREE.Group();   // moves forward to shorten the wheelbase
  drive.add(axle(0.9, 1.55, true));
  drive.add(axle(-1.1, 1.55, true, true));
  tandemGuard(drive, 0.9, -1.1, mFender);
  tractor.add(drive);

  /* ---- trailer ---------------------------------------------------------- */
  /* Built pointing down -X from a pivot at the kingpin, so scaling `len`
     lengthens it backwards without moving where it couples to the tractor. */

  /* Trailer ribs. Real vans are corrugated; a flat white slab is the single
     biggest thing that made this read as a toy. Drawn once and repeated along
     the wall, with the repeat driven by trailer length so the pitch stays
     constant no matter how far the trailer is scaled. */
  const ribCv = document.createElement('canvas');
  ribCv.width = 64; ribCv.height = 8;
  const rbx = ribCv.getContext('2d');
  rbx.fillStyle = '#ffffff'; rbx.fillRect(0, 0, 64, 8);
  rbx.fillStyle = 'rgba(0,0,0,0.10)'; rbx.fillRect(56, 0, 5, 8);
  rbx.fillStyle = 'rgba(255,255,255,0.9)'; rbx.fillRect(61, 0, 3, 8);
  const ribTex = new THREE.CanvasTexture(ribCv);
  ribTex.wrapS = ribTex.wrapT = THREE.RepeatWrapping;
  ribTex.colorSpace = THREE.SRGBColorSpace;
  ribTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const mWall = mShell.clone();
  mWall.map = ribTex;


  /* DOT conspicuity tape. Every trailer on a US road carries this red-and-white
     banding, and its absence is what makes a white box read as a prop. */
  const tapeCv = document.createElement('canvas');
  tapeCv.width = 64; tapeCv.height = 8;
  const tpx = tapeCv.getContext('2d');
  for (let i = 0; i < 4; i++) {
    tpx.fillStyle = i % 2 ? '#c8342c' : '#f2f2f2';
    tpx.fillRect(i * 16, 0, 16, 8);
  }
  const tapeTex = new THREE.CanvasTexture(tapeCv);
  tapeTex.wrapS = tapeTex.wrapT = THREE.RepeatWrapping;
  tapeTex.colorSpace = THREE.SRGBColorSpace;
  const mTape = new THREE.MeshStandardMaterial({ map: tapeTex, roughness: 0.45, metalness: 0.05 });

  const trailer = new THREE.Group();
  trailer.position.set(1.4, 0, 0);
  truck.add(trailer);

  const unit = (w, h, d, r, m) => {
    const mesh = box(1, h, d, r, m);
    mesh.geometry.translate(-0.5, 0, 0);   // pivot at +X end, extends to -X
    return mesh;
  };

  const deck = new THREE.Group();
  const deckMesh = unit(1, 0.42, 3.5, 0.08, mInk);
  deck.add(deckMesh);
  deck.position.y = 2.62;
  trailer.add(deck);

  const walls = new THREE.Group();
  const wallL = unit(1, 4.5, 0.16, 0.06, mWall); wallL.position.set(0, 2.25, 1.7);
  const wallR = unit(1, 4.5, 0.16, 0.06, mWall); wallR.position.set(0, 2.25, -1.7);
  walls.add(wallL, wallR);
  walls.position.y = 2.83;
  trailer.add(walls);

  const roof = new THREE.Group();
  const roofMesh = unit(1, 0.18, 3.5, 0.07, mShell);
  roof.add(roofMesh);
  roof.position.y = 7.35;
  trailer.add(roof);

  // headboard for flatbed / nose wall for van
  const nose = box(0.18, 4.5, 3.45, 0.07, mShell);
  nose.position.set(0.09, 5.1, 0);
  trailer.add(nose);

  const reeferUnit = new THREE.Group();
  const ru = box(1.0, 2.4, 3.0, 0.22, mShell);
  reeferUnit.add(put(ru, 0.55, 0, 0));
  reeferUnit.add(put(box(0.22, 1.5, 2.0, 0.1, mInk), 1.06, 0, 0));
  reeferUnit.position.set(0.1, 6.1, 0);
  trailer.add(reeferUnit);

  // rear frame + doors, parked at the tail
  const tail = new THREE.Group();
  /* Two hinged panels rather than one back wall — the whole act turns on these
     being able to fly open. Each is pivoted on its outboard edge. */
  const doorL = new THREE.Group();
  const dL = box(0.16, 4.4, 1.72, 0.05, mShell);
  dL.position.z = -0.86;   // inboard of the hinge at z=+1.72
  doorL.add(dL);
  doorL.position.set(0, 5.1, 1.72);
  const doorR = new THREE.Group();
  const dR = box(0.16, 4.4, 1.72, 0.05, mShell);
  dR.position.z = 0.86;    // inboard of the hinge at z=-1.72
  doorR.add(dR);
  doorR.position.set(0, 5.1, -1.72);
  tail.add(doorL, doorR);
  [doorL, doorR].forEach((d) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.0, 8), mChrome);
    bar.position.set(0.12, 0, d === doorL ? 0.5 : -0.5);
    d.add(bar);
  });
  tail.add(put(box(0.5, 0.3, 3.5, 0.1, mInk), -0.2, 2.5, 0));      // ICC bar
  tail.add(put(box(0.08, 0.34, 3.3, 0.02, mTape), -0.3, 2.95, 0));  // rear tape
  tail.add(put(box(0.28, 0.4, 0.6, 0.1, mTail), -0.4, 2.95, 1.4));
  tail.add(put(box(0.28, 0.4, 0.6, 0.1, mTail), -0.4, 2.95, -1.4));
  /* Red clearance lamps across the top of the rear frame — the three-in-a-row
     you actually see coming up behind a trailer at night. */
  [-1.3, 0, 1.3].forEach((z) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), mTail);
    m.scale.set(0.8, 0.7, 1);
    tail.add(put(m, -0.22, 7.3, z));
  });
  trailer.add(tail);

  const deckPlate = unit(1, 0.1, 3.44, 0.04, mSteel);   // flatbed deck surface
  deckPlate.position.y = 2.9;
  const deckPlateG = new THREE.Group();
  deckPlateG.add(deckPlate);
  trailer.add(deckPlateG);

  const bogie = new THREE.Group();
  bogie.add(axle(0, 1.55, true));
  bogie.add(axle(-2.2, 1.55, true, true));
  /* Trailer guards are dark poly on a real van, not painted to match the box —
     a white arch on a white trailer would just disappear. */
  const mFenderDark = mInk.clone();
  mFenderDark.side = THREE.DoubleSide;
  tandemGuard(bogie, 0, -2.2, mFenderDark);
  trailer.add(bogie);

  const gear = new THREE.Group();
  [1.3, -1.3].forEach((z) => {
    gear.add(put(box(0.32, 2.3, 0.32, 0.06, mSteel), 0, 1.25, z));
    gear.add(put(box(0.7, 0.18, 0.7, 0.05, mInk), 0, 0.12, z));
  });
  gear.position.x = -5.5;
  trailer.add(gear);

  const tapeL = unit(1, 0.34, 0.06, 0.02, mTape); tapeL.position.set(0, 2.5, 1.79);
  const tapeR = unit(1, 0.34, 0.06, 0.02, mTape); tapeR.position.set(0, 2.5, -1.79);
  const tapeG = new THREE.Group();
  tapeG.add(tapeL, tapeR);
  trailer.add(tapeG);

  const skirt = unit(1, 1.5, 0.12, 0.05, mShell);
  const skirtG = new THREE.Group();
  const sL = skirt.clone(); sL.position.set(0, 1.85, 1.6);
  const sR = skirt.clone(); sR.position.set(0, 1.85, -1.6);
  skirtG.add(sL, sR);
  trailer.add(skirtG);



  /* ---- sky --------------------------------------------------------------- */
  /* An inside-out sphere carrying a painted dusk sky. Without it the horizon
     is a flat CSS gradient and the road runs off into nothing, which is most of
     why the shot felt like a turntable rather than a place. */
  const skyCv = document.createElement('canvas');
  skyCv.width = 2048; skyCv.height = 1024;
  const sx2 = skyCv.getContext('2d');
  const SKY_W = 2048, SKY_H = 1024;
  const HORIZON = 0.49 * SKY_H;

  /* Sphere UVs run v=0 at the top pole to v=1 at the bottom, so the horizon has
     to sit at v=0.49 — near the equator. Painting a normal sky-to-ground
     gradient across the full height puts the bright horizon under the road.

     The palette is a real rural night: almost black overhead, and the only
     brightness low down, where distant towns throw light back into the haze. */
  const sg = sx2.createLinearGradient(0, 0, 0, SKY_H);
  sg.addColorStop(0.00, '#02040a');   // zenith — nearly black
  sg.addColorStop(0.22, '#040814');
  sg.addColorStop(0.38, '#070f20');
  sg.addColorStop(0.46, '#0d1a2e');
  sg.addColorStop(0.49, '#16283f');   // horizon haze
  sg.addColorStop(0.50, '#0a1220');   // and immediately below it, ground
  sg.addColorStop(0.62, '#060b14');
  sg.addColorStop(1.00, '#03060b');
  sx2.fillStyle = sg;
  sx2.fillRect(0, 0, SKY_W, SKY_H);

  /* ---- the Milky Way ------------------------------------------------------
     A soft diagonal swathe with a dust lane down the middle. Drawn under
     rotation so it crosses the sky as a great circle rather than sitting as a
     horizontal stripe, which is the giveaway on a painted dome. */
  sx2.save();
  sx2.translate(SKY_W * 0.62, HORIZON * 0.58);
  sx2.rotate(-0.62);
  for (let i = 0; i < 260; i++) {
    const x = (Math.random() - 0.5) * 1900;
    const spread = 200 * (1 - Math.abs(x) / 1900);
    const y = (Math.random() - 0.5) * spread * 2;
    const r = 26 + Math.random() * 96;
    const g = sx2.createRadialGradient(x, y, 0, x, y, r);
    const a2 = 0.035 + Math.random() * 0.05;
    g.addColorStop(0, `rgba(196,206,236,${a2})`);
    g.addColorStop(1, 'rgba(196,206,236,0)');
    sx2.fillStyle = g;
    sx2.beginPath(); sx2.arc(x, y, r, 0, Math.PI * 2); sx2.fill();
  }
  // The dark rift: dust in front of the band, without which it reads as fog.
  for (let i = 0; i < 90; i++) {
    const x = (Math.random() - 0.5) * 1800;
    const y = (Math.random() - 0.5) * 60;
    const r = 30 + Math.random() * 80;
    const g = sx2.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(3,6,13,0.5)');
    g.addColorStop(1, 'rgba(3,6,13,0)');
    sx2.fillStyle = g;
    sx2.beginPath(); sx2.arc(x, y, r, 0, Math.PI * 2); sx2.fill();
  }
  sx2.restore();

  /* No stars are painted into the dome. The hero act closes on a narrow lens,
     which magnifies this texture enormously — painted stars ballooned into soft
     blobs the size of a fist. The point layer below carries them instead, at a
     fixed size on screen whatever the focal length. */

  /* Light-pollution domes: the warm glow distant towns push into the haze. In
     the reference photo this is the only warmth anywhere in the frame. */
  [0.12, 0.44, 0.78].forEach((cx, i) => {
    const w = 260 + i * 120;
    const g = sx2.createRadialGradient(SKY_W * cx, HORIZON, 0, SKY_W * cx, HORIZON, w);
    g.addColorStop(0, `rgba(${i === 1 ? '255,186,110' : '212,178,132'},${0.2 - i * 0.04})`);
    g.addColorStop(1, 'rgba(212,178,132,0)');
    sx2.fillStyle = g;
    sx2.fillRect(SKY_W * cx - w, HORIZON - w, w * 2, w);
  });

  /* Mountains. Painted into the dome rather than built as geometry: at this
     distance a ridge IS a silhouette. Two layers — a hazy far range and a
     darker nearer one — because a single ridge reads as a cut-out. Heights
     wrap end-to-end so the seam does not show as the texture scrolls. */
  const ridge = (amp, step, fill, drop) => {
    const pts = [];
    for (let x = 0; x <= SKY_W + step; x += step) {
      pts.push(amp * (0.3 + Math.random() * 0.7));
    }
    pts[pts.length - 1] = pts[0];
    sx2.fillStyle = fill;
    sx2.beginPath();
    sx2.moveTo(0, HORIZON + drop);
    pts.forEach((h, i) => sx2.lineTo(i * step, HORIZON + drop - h));
    sx2.lineTo(SKY_W, HORIZON + drop);
    sx2.closePath();
    sx2.fill();
  };
  ridge(88, 190, 'rgba(14,24,42,0.85)', 3);   // far range
  ridge(52, 120, 'rgba(7,13,24,0.95)', 6);    // nearer hills, almost black

  const skyTex = new THREE.CanvasTexture(skyCv);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;

  /* The painted canvas above is still built, but only as the fallback ground
     the dome shows until the HDRI lands — and as the source for the mountain
     silhouettes, which a real photograph of a different place cannot provide. */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(320, 72, 44),
    new THREE.MeshBasicMaterial({
      map: skyTex, side: THREE.BackSide, toneMapped: false, depthWrite: false,
      /* fog: false is not optional on a dome. At radius 320 the exponential fog
         resolves to ~84% fog colour, which flattened the whole sky to one navy
         wash and swallowed every star. */
      fog: false,
    })
  );
  sky.renderOrder = -1;
  scene.add(sky);

  /* ---- the real sky -------------------------------------------------------
     A CC0 night HDRI from Poly Haven (Greg Zaal, "Dikhololo Night"). This does
     two jobs at once that the canvas could only approximate: it IS the sky, and
     it is the probe every reflective surface on the truck samples — so the
     chrome and the paint now pick up a real night rather than a painted guess.

     Loaded async and swapped in on arrival, so a slow connection gets the
     painted dome rather than a black screen. */
  new RGBELoader()
    .setPath('/assets/img/env/')
    .load('dikhololo_night_1k.hdr', (hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const rt = pmrem.fromEquirectangular(hdr);
      scene.environment = rt.texture;
      /* Deliberately NOT scene.background. The HDRI's job here is light, and at
         that it is unbeatable — every reflective surface on the truck now
         samples a real night. As a visible backdrop it is the wrong move: it is
         a specific African skyline with its own lights and terrain, and 1k
         equirect stretched across the sky is visibly soft. The painted dome
         plus the point stars stay as what you actually look at. */
      hdr.dispose();
      draw();
    }, undefined, () => { /* offline: the painted dome stands in */ });

  /* ---- stars as real points ----------------------------------------------
     Painted into the dome they came out as soft smudges: the shot only sees a
     narrow band of sky, so that patch of texture is magnified about sevenfold
     and linear filtering turns every star into a blur. Points stay a fixed
     size on screen no matter how the dome is stretched, which is what makes
     them read as stars. */
  const starDotCv = document.createElement('canvas');
  starDotCv.width = starDotCv.height = 32;
  const sdx = starDotCv.getContext('2d');
  const sdg = sdx.createRadialGradient(16, 16, 0, 16, 16, 16);
  sdg.addColorStop(0, 'rgba(255,255,255,1)');
  sdg.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  sdg.addColorStop(1, 'rgba(255,255,255,0)');
  sdx.fillStyle = sdg; sdx.fillRect(0, 0, 32, 32);
  const starDot = new THREE.CanvasTexture(starDotCv);

  const starLayer = (count, size, opacity) => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      /* Above the horizon only, and biased low: the camera never looks far up,
         so scattering them evenly over the hemisphere wastes most of them. */
      const alt = Math.pow(Math.random(), 1.9) * (Math.PI * 0.47);
      const az = Math.random() * Math.PI * 2;
      const r = 300;
      pos[i * 3]     = Math.cos(alt) * Math.cos(az) * r;
      pos[i * 3 + 1] = Math.sin(alt) * r + 2;
      pos[i * 3 + 2] = Math.cos(alt) * Math.sin(az) * r;

      const t = Math.random();
      const c = t < 0.72 ? [0.93, 0.95, 1.0] : t < 0.9 ? [1.0, 0.90, 0.78] : [0.76, 0.85, 1.0];
      const b = 0.45 + Math.pow(Math.random(), 1.8) * 0.55;
      col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({
      size, map: starDot, vertexColors: true, transparent: true, opacity,
      sizeAttenuation: false, depthWrite: false, fog: false, toneMapped: false,
      blending: THREE.AdditiveBlending,
    }));
    m.renderOrder = -1;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };

  starLayer(LOW ? 520 : 2000, 2.2, 0.85);   // the field
  starLayer(LOW ? 60 : 190, 4.4, 0.9);      // the bright ones

  /* ---- road ------------------------------------------------------------- */
  /* A soft strip of asphalt with lane dashes, alpha-faded at every edge so it
     melts into the cream page instead of sitting on it as a hard rectangle.
     Scrolling its texture is what actually sells the truck as moving. */
  const roadCv = document.createElement('canvas');
  roadCv.width = 1024; roadCv.height = 512;
  const rx = roadCv.getContext('2d');

  /* The whole cross-section is painted into one texture, V running ACROSS the
     road: verge, gravel shoulder, edge line, carriageway, and back out again.
     A bare grey strip with a dashed line down it was the giveaway — real
     highway has an edge to it, and that edge is what gives it width. */
  const band = (v0, v1, fill) => { rx.fillStyle = fill; rx.fillRect(0, v0 * 512, 1024, (v1 - v0) * 512); };
  /* No painted verge any more. There is real, lit grass under this plane now,
     and a hand-painted dark green band on top of it was the black stripe
     running the length of the road. The texture stops at the gravel. */
  band(0, 1, '#4c515a');                       // carriageway base
  band(0.00, 0.09, '#4a4740');                 // gravel shoulder
  band(0.91, 1.00, '#4a4740');

  // Wheel-polish: the lanes are lighter where tyres have burnished them.
  [[0.20, 0.29], [0.38, 0.47], [0.53, 0.62], [0.71, 0.80]].forEach(([a, b]) => {
    const g = rx.createLinearGradient(0, a * 512, 0, b * 512);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.07)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    rx.fillStyle = g; rx.fillRect(0, a * 512, 1024, (b - a) * 512);
  });

  for (let i = 0; i < 7000; i++) {             // asphalt grain
    const v = 0.11 + Math.random() * 0.78;
    rx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    rx.fillRect(Math.random() * 1024, v * 512, 2, 2);
  }
  for (let i = 0; i < 260; i++) {              // gravel speckle on the shoulders
    const v = Math.random() < 0.5 ? 0.005 + Math.random() * 0.08 : 0.915 + Math.random() * 0.08;
    rx.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.12})`;
    rx.fillRect(Math.random() * 1024, v * 512, 2, 2);
  }

  /* Markings run ALONG the road, so they are bands of constant V. Drawn across
     V they would come out as a ladder of rungs. */
  rx.fillStyle = 'rgba(236,238,240,0.92)';     // solid edge lines
  rx.fillRect(0, 0.093 * 512, 1024, 6);
  rx.fillRect(0, 0.895 * 512, 1024, 6);
  for (let x = 0; x < 1024; x += 170) {        // centre dashes
    rx.fillRect(x, 0.497 * 512, 96, 7);
  }
  rx.fillStyle = 'rgba(236,238,240,0.55)';     // inner lane dashes, offset
  for (let x = 85; x < 1024; x += 210) {
    rx.fillRect(x, 0.30 * 512, 74, 5);
    rx.fillRect(x, 0.695 * 512, 74, 5);
  }
  const roadTex = new THREE.CanvasTexture(roadCv);
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(9, 1);
  roadTex.colorSpace = THREE.SRGBColorSpace;
  roadTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const fadeCv = document.createElement('canvas');
  fadeCv.width = fadeCv.height = 256;
  const fx = fadeCv.getContext('2d');
  const fg = fx.createRadialGradient(128, 128, 30, 128, 128, 128);
  /* Opaque greyscale, for the same reason as the ground's rim fade below: an
     alphaMap is read from the GREEN channel, and a canvas that ramps its ALPHA
     to zero leaves undefined RGB behind for the browser to invent. */
  fg.addColorStop(0, '#ffffff');
  fg.addColorStop(0.52, '#d9d9d9');
  fg.addColorStop(1, '#000000');
  fx.fillStyle = fg; fx.fillRect(0, 0, 256, 256);
  const fadeTex = new THREE.CanvasTexture(fadeCv);

  /* A STRIP, not a slab. A square ground plane at this camera distance fills
     the frame and reads as a white field rather than a road. */
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(170, 38),
    /* Unlit on purpose: the key light that makes the paintwork sing blows
       asphalt out to near-white. The texture carries all of its value. */
    new THREE.MeshBasicMaterial({
      map: roadTex, alphaMap: fadeTex, transparent: true,
      depthWrite: false, toneMapped: false,
    })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(-8, 0.01, 0);
  /* Explicit order, not insertion order: the road and the ground are all but
     coplanar and both draw transparent with depth-write off, so three sorts
     them by camera distance and the winner flips as the shot moves. */
  road.renderOrder = 2;
  truck.add(road);

  /* Ground beyond the carriageway. Without it the trees stand on nothing — the
     road plane stops at z +-23 and everything past that was open sky, so the
     treeline appeared to hover.

     It is not flat: the vertices roll gently, ramping in from zero at the
     roadside so the tarmac never ends up floating above or sunk into a hill. */
  /* Photographed grass (Poly Haven "Aerial Grass Rock", CC0) with its normal and
     roughness maps. The hand-painted canvas it replaces could carry colour but
     never surface — the verge read as flat felt because there was nothing for
     the light to catch on. */
  const texLoader = new THREE.TextureLoader().setPath('/assets/img/ground/');
  const groundMap = (file, srgb) => {
    const t = texLoader.load(file);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(44, 44);   // fine enough to read blades, coarse enough not to alias to mush
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const groundTex = groundMap('grass_diff.jpg', true);

  /* Rim fade for the ground, and the source of the black spots on iOS.
     This ramp is OPAQUE GREYSCALE — white centre to black edge — and it must
     stay that way. It used to be rgba(255,255,255,alpha), fading the alpha
     channel to 0 at the rim, which is the obvious way to write a fade and is
     wrong here for two compounding reasons:

       - three.js reads an alphaMap's GREEN channel, not its alpha, so the
         ramp being fed to the shader was never the ramp that was drawn;
       - a 2D canvas stores premultiplied alpha, and where alpha reaches 0 the
         un-premultiplied RGB is 0/0 — undefined. Browsers are free to resolve
         that however they like, and WebKit and Chrome resolve it differently.

     So WebKit got junk in the green channel, the mip chain spread it across
     the field, and the ground picked up soft dark ellipses that no amount of
     terrain, texture or lighting work could shift — because none of those were
     ever the cause. Chrome resolved the same texture cleanly, which is exactly
     why this only ever reproduced on the phone.

     Greyscale in RGB has no premultiplication step and no undefined region,
     so what is drawn is what is sampled. Verified on an iPhone in Safari:
     ramp in alpha -> blobs, same ramp in RGB -> clean. */
  const groundFadeCv = document.createElement('canvas');
  groundFadeCv.width = groundFadeCv.height = 128;
  const gfx = groundFadeCv.getContext('2d');
  const gfg = gfx.createRadialGradient(64, 64, 8, 64, 64, 64);
  gfg.addColorStop(0, '#ffffff');
  gfg.addColorStop(0.62, '#f0f0f0');
  gfg.addColorStop(1, '#000000');
  gfx.fillStyle = gfg; gfx.fillRect(0, 0, 128, 128);

  /* Flat, and one quad. Every previous attempt at the "black spots" tuned the
     displacement amplitude, and none of them could work: the plane was 72x72
     segments, so ANY displacement gives each 7-unit quad its own normal and
     computeVertexNormals paints a grid of shading cells across the field. That
     grid was the spots. Reducing the amplitude only made them fainter.

     One segment means one normal everywhere and nothing for the light to vary
     across, which is also 5,184 fewer vertices. A night verge seen from a
     moving vehicle has nothing to gain from rolling terrain. */
  const groundGeo = new THREE.PlaneGeometry(520, 520);

  const ground = new THREE.Mesh(
    groundGeo,
    new THREE.MeshStandardMaterial({
      /* Colour map only: the roughness and normal maps both put artefacts on a
         plane this large seen this obliquely, and neither earns its keep at
         night. The tint stays mild — tinting the material as WELL as the map
         multiplies two sRGB-decoded darks and crushes the verge to near-black. */
      map: groundTex,
      color: 0x93a58c, roughness: 1, metalness: 0, envMapIntensity: 0.35,
      alphaMap: new THREE.CanvasTexture(groundFadeCv),
      transparent: true, depthWrite: false,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-8, -0.03, 0);
  ground.renderOrder = 1;
  truck.add(ground);

  /* ---- roadside trees ----------------------------------------------------
     Cutouts on crossed planes, not geometry. Low-poly cones never stopped
     reading as cones however many tiers they got, because the thing that makes
     a tree legible is the RAGGED EDGE — thousands of small breaks in the
     silhouette where light passes between the needles. You cannot build that
     with polygons at any sane count, but you can paint it.

     Each foliage texture is drawn here as a real silhouette with alpha, then
     mapped onto two quads crossed at 90 degrees, so it holds up from any angle
     as the camera walks around the scene. Alpha-tested rather than blended, so
     they sort correctly against each other with no transparency ordering. */

  /* Real generated trees, not cutouts. EZ-Tree (MIT, Daniel Greenheck) grows
     them procedurally: a trunk that subdivides into tapered branch geometry,
     with leaf cards on the tips. That gets the one thing painted billboards
     never could — actual depth, so a tree still looks like a tree when the
     camera moves past it instead of being a picture facing you.

     A handful of species are grown once at boot, then each is drawn as an
     InstancedMesh so the whole treeline is a few draw calls. */
  const TREES = LOW ? 48 : 210;   // 48 still cuts the phone's tree work by ~77%
  const TREE_SPAN = 300;

  /* Two instanced meshes per species — branches and leaves carry different
     materials, so they cannot share one. */
  const treeMeshes = [];
  const treeSpecies = [];
  const treeNorm = [];      // per species: multiplier that makes the tree 1 unit tall

  import('ez-tree').then(({ Tree, TreePreset }) => {
    const picks = LOW
      ? ['Pine Medium', 'Oak Medium']
      : ['Pine Large', 'Pine Medium', 'Oak Medium', 'Aspen Medium'];

    picks.forEach((name, si) => {
      const t = new Tree();
      t.loadPreset(name);
      /* Trimmed from the preset defaults: these are built for hero shots, and
         at 50 metres in the dark the extra recursion is invisible cost. */
      t.options.seed = 1000 + si * 137;
      t.generate();

      /* EZ-Tree grows at its own world scale — a "Pine Large" comes out tens of
         units tall — so measure it and normalise, rather than assuming. Getting
         this wrong put trunks the width of the road across the whole frame. */
      const box = new THREE.Box3().setFromObject(t);
      /* Normalise on the LARGEST dimension, not height. A generated oak spreads
         wider than it is tall, so height-only normalisation let its canopy run
         out to twice the intended size and reach across the road. */
      const grown = Math.max(
        0.001,
        box.max.y - box.min.y,
        box.max.x - box.min.x,
        box.max.z - box.min.z
      );
      treeNorm.push(1 / grown);

      /* Bake each part's own transform into its geometry before instancing.
         Taking src.geometry alone silently drops whatever position and scale
         the mesh carried inside the tree — which is exactly why the foliage
         ended up hovering over the truck at the world origin while the trunks
         stood correctly out on the verge. */
      t.updateMatrixWorld(true);

      const parts = [];
      [t.branchesMesh, t.leavesMesh].forEach((src) => {
        if (!src || !src.geometry) return;
        /* CLONE before touching it. EZ-Tree caches leaf materials by leaf type,
           so several species hand back the same object — darkening it in place
           compounded once per species and drove the foliage to about 3% of its
           brightness. The trees were never bare; the leaves were black. */
        const mat = (Array.isArray(src.material) ? src.material[0] : src.material).clone();
        /* Alpha-cut rather than blended, so leaves sort against each other. */
        /* 0.4 stripped every leaf off the tree. Leaf cards are mostly empty
           texture, and once the mip chain averages that alpha down at distance
           almost nothing clears a cut that high — the whole treeline came out
           as bare winter branches. Keep the blend and cut only the near-zero. */
        if (mat.transparent) { mat.alphaTest = 0.08; mat.depthWrite = true; }
        mat.side = THREE.DoubleSide;
        /* The presets are lit for daylight hero shots. Under a night sky the
           foliage has to come a long way down or it glows. */
        if (mat.color) mat.color.multiplyScalar(0.6);
        if ('roughness' in mat) mat.roughness = Math.max(mat.roughness, 0.85);
        if ('envMapIntensity' in mat) mat.envMapIntensity = 0.4;
        const geo = src.geometry.clone();
        geo.applyMatrix4(src.matrixWorld);
        const im = new THREE.InstancedMesh(geo, mat, TREES);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.frustumCulled = false;
        im.count = 0;
        truck.add(im);
        treeMeshes.push(im);
        parts.push(im);
      });
      treeSpecies.push(parts);
    });

    /* Species are assigned only once the trees exist, so the counts line up. */
    const per = treeSpecies.map(() => 0);
    treeSeed.forEach((td) => {
      td.species = td.pick % treeSpecies.length;
      td.idx = per[td.species]++;
    });
    treeSpecies.forEach((parts, i) => parts.forEach((m) => { m.count = per[i]; }));
    treesReady = true;
    draw();
  }).catch((err) => {
    console.warn('[Rai] tree generator unavailable — verge stays bare.', err);
  });

  let treesReady = false;

  const treeSeed = [];
  for (let i = 0; i < TREES; i++) {
    const side = Math.random() < 0.5 ? -1 : 1;
    /* Two bands: a scattering along the fence line, and the treeline behind it.
       One band alone reads either as a wall set back from nothing, or as trees
       growing out of the hard shoulder. */
    const near = Math.random() < 0.42;
    treeSeed.push({
      pick: i,                      // resolved to a species once they are grown
      species: 0,
      idx: 0,
      z: side * (near ? 33 + Math.random() * 30 : 66 + Math.pow(Math.random(), 0.7) * 86),
      phase: Math.random() * TREE_SPAN,
      /* Near trees are deliberately smaller. These have real canopies — a
         generated oak spreads nearly as wide as it is tall — so one sized for
         the far treeline would reach straight over the carriageway if planted
         on the fence line. At 33 out and 8-14 tall the canopy stops around
         z 26, and the road (half-width 19) stays clear. */
      scale: near ? 8 + Math.random() * 6 : 13 + Math.pow(Math.random(), 0.8) * 13,
      spin: Math.random() * Math.PI * 2,
    });
  }

  /* ---- the shatter, and the wordmark it becomes -------------------------- */
  /* The whole rig comes apart, not its cargo. Shard origins are sampled off the
     truck's own geometry and each shard keeps the colour of the part it came
     from, so orange cab, white trailer and black tyre debris stay distinct. */
  const PN = LOW ? 1600 : 7000;
  const shardGeo = new THREE.TetrahedronGeometry(0.17);
  const shardMat = new THREE.MeshStandardMaterial({
    metalness: 0.35, roughness: 0.45,
    emissive: 0xf2803f, emissiveIntensity: 0,
  });
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, PN);
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shards.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PN * 3), 3);
  shards.frustumCulled = false;
  shards.visible = false;
  scene.add(shards);

  const sStart = new Float32Array(PN * 3);
  const sVel   = new Float32Array(PN * 3);
  const sWord  = new Float32Array(PN * 3);   // seat inside the wordmark, local
  const sAxis  = new Float32Array(PN * 3);
  const sSpin  = new Float32Array(PN);
  const sScale = new Float32Array(PN);
  const sDelay = new Float32Array(PN);

  /* Sampled after the rig is fully assembled, so every part is represented. */
  function seedShards() {
    const pool = [];
    const v = new THREE.Vector3();
    truck.updateMatrixWorld(true);
    truck.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o === road || o === shadow) return;
      const pos = o.geometry?.attributes?.position;
      if (!pos) return;
      const col = o.material?.color || new THREE.Color(0xffffff);
      const step = Math.max(1, Math.floor(pos.count / 300));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        pool.push(v.x, v.y, v.z, col.r, col.g, col.b);
      }
    });
    if (!pool.length) return;
    const n = pool.length / 6;
    const c = new THREE.Color();
    for (let i = 0; i < PN; i++) {
      const h = (Math.random() * n) | 0;
      const x = pool[h * 6], y = pool[h * 6 + 1], z = pool[h * 6 + 2];
      sStart[i * 3] = x; sStart[i * 3 + 1] = y; sStart[i * 3 + 2] = z;

      /* Blown backwards and outwards from the point of impact, which is the
         rear of the trailer — so the debris comes at the camera. */
      const dx = x - (-26), dy = y - 3.4, dz = z;
      const d = Math.max(1, Math.hypot(dx, dy, dz));
      sVel[i * 3]     = -(0.5 + Math.random() * 1.2) + dx / d * 0.5;
      sVel[i * 3 + 1] = dy / d * 0.7 + Math.random() * 0.5;
      sVel[i * 3 + 2] = dz / d * 0.9 + (Math.random() - 0.5) * 0.6;

      const ax = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize();
      sAxis[i * 3] = ax.x; sAxis[i * 3 + 1] = ax.y; sAxis[i * 3 + 2] = ax.z;
      sSpin[i] = (Math.random() - 0.5) * 10;
      sScale[i] = 0.45 + Math.random() * 0.85;
      sDelay[i] = Math.random() * 0.08;

      c.setRGB(pool[h * 6 + 3], pool[h * 6 + 4], pool[h * 6 + 5]);
      shards.instanceColor.setXYZ(i, c.r, c.g, c.b);
    }
    shards.instanceColor.needsUpdate = true;
  }

  /* ---- the wordmark ------------------------------------------------------ */
  /* Text, not the emblem: letterforms survive being drawn as loose particles,
     an emblem turns to mush. One canvas is both the shard targets and the
     texture of the solid plate, so they line up by construction. */
  const MARK_W = 1500, MARK_H = 340, MARK_SPAN = 30;
  const markCv = document.createElement('canvas');
  markCv.width = MARK_W; markCv.height = MARK_H;
  const markTex = new THREE.CanvasTexture(markCv);
  markTex.colorSpace = THREE.SRGBColorSpace;
  markTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const logoGroup = new THREE.Group();
  logoGroup.position.set(MARK_AT[0], MARK_AT[1], MARK_AT[2]);
  scene.add(logoGroup);

  const logoMat = new THREE.MeshBasicMaterial({
    map: markTex, transparent: true, opacity: 0,
    depthWrite: false, depthTest: false, toneMapped: false,
  });
  const logoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(MARK_SPAN, MARK_SPAN * MARK_H / MARK_W), logoMat
  );
  logoPlane.visible = false;
  logoGroup.add(logoPlane);

  let markReady = false;

  function buildMark() {
    const x = markCv.getContext('2d', { willReadFrequently: true });
    x.clearRect(0, 0, MARK_W, MARK_H);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '700 176px "Space Grotesk", Inter, sans-serif';

    const g = x.createLinearGradient(MARK_W * 0.12, 0, MARK_W * 0.95, 0);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.52, '#ffd9c0');
    g.addColorStop(1, '#f2803f');
    x.fillStyle = g;
    x.fillText('Rai Logistics', MARK_W / 2, MARK_H / 2);
    markTex.needsUpdate = true;

    const data = x.getImageData(0, 0, MARK_W, MARK_H).data;
    const hits = [];
    for (let py = 0; py < MARK_H; py += 2) {
      for (let px = 0; px < MARK_W; px += 2) {
        if (data[(py * MARK_W + px) * 4 + 3] > 140) hits.push(px, py);
      }
    }
    if (!hits.length) return;
    const k = MARK_SPAN / MARK_W, n = hits.length / 2;
    for (let i = 0; i < PN; i++) {
      const h = (Math.random() * n) | 0;
      sWord[i * 3]     = (hits[h * 2] - MARK_W / 2) * k;
      sWord[i * 3 + 1] = -(hits[h * 2 + 1] - MARK_H / 2) * k;
      sWord[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    }
    markReady = true;
  }

  /* ---- contact shadow --------------------------------------------------- */
  const sc = document.createElement('canvas');
  sc.width = sc.height = 256;
  const sx = sc.getContext('2d');
  const grad = sx.createRadialGradient(128, 128, 8, 128, 128, 126);
  grad.addColorStop(0, 'rgba(24,20,14,0.42)');
  grad.addColorStop(0.55, 'rgba(24,20,14,0.16)');
  grad.addColorStop(1, 'rgba(24,20,14,0)');
  sx.fillStyle = grad;
  sx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  truck.add(shadow);

  /* ---- applying a configuration ----------------------------------------- */
  const cur = {};
  FIELDS.forEach((f) => { cur[f] = EQUIP[0][f]; });

  function apply(s) {
    const len = s.len;

    deckMesh.scale.x = len;
    wallL.scale.x = len; wallR.scale.x = len;
    roofMesh.scale.x = len;
    deckPlate.scale.x = len;
    sL.scale.x = len; sR.scale.x = len;
    ribTex.repeat.set(len * 1.25, 1);
    tapeTex.repeat.set(len * 0.85, 1);
    tapeL.scale.x = len; tapeR.scale.x = len;

    walls.scale.y = Math.max(0.0001, s.walls);
    roof.visible = s.roof > 0.02;
    roof.position.y = 2.83 + 4.5 * s.walls;
    nose.scale.y = Math.max(0.35, s.walls);
    nose.position.y = 2.83 + 2.25 * Math.max(0.35, s.walls);

    reeferUnit.scale.setScalar(Math.max(0.0001, s.reefer));
    reeferUnit.visible = s.reefer > 0.02;

    tail.position.x = -len;
    tail.scale.y = Math.max(0.12, s.walls);
    tail.children[0].position.y = 5.1;

    deckPlateG.visible = s.deckPlate > 0.02;
    deckPlateG.scale.y = Math.max(0.0001, s.deckPlate);

    bogie.visible = s.bogie > 0.02;
    bogie.position.x = -len + 3.4;
    gear.visible = s.gear > 0.02;
    skirtG.visible = s.walls > 0.3 && s.bogie > 0.5;

    trailer.visible = s.trailer > 0.02;
    trailer.scale.setScalar(1);
    trailerDrop = (1 - s.trailer) * -1.2;

    // The box-truck configuration: sleeper retracts and the drive axles come
    // forward, which is exactly how a straight truck differs from a sleeper cab.
    sleeper.scale.x = Math.max(0.0001, s.sleeper);
    fairing.scale.x = Math.max(0.0001, s.sleeper);
    fairing.visible = s.sleeper > 0.06;   // otherwise it leaves a fin on the cab

    /* A straight truck's rear axle sits UNDER its body, so the drive group moves
       back — not forward. Moving it toward the cab shortens the wheelbase like a
       day cab, which leaves the box overhanging thin air. */
    drive.position.x = lerp(-4.0, 0, s.wheelbase);
    rails.scale.x = s.rails;

    const wheelSpan = 10 + (s.trailer > 0.5 ? len : 0);
    shadow.scale.set(wheelSpan + 12, 13, 1);
    shadow.position.x = 6 - wheelSpan / 2;
  }

  /* ---- scroll ----------------------------------------------------------- */
  const heroEl = document.getElementById('heroStage');
  const section = document.getElementById('rig');
  const deskEl = document.getElementById('desk');

  /* Which section owns the background, in document order. Anything missing from
     the page is simply skipped, so this survives sections being cut. */
  const LOOK_ORDER = [
    ['#desk', 'desk'], ['#services', 'services'], ['#process', 'process'],
    ['#pricing', 'pricing'], ['#reviews', 'reviews'], ['#faq', 'faq'], ['.cta', 'cta'],
  ]
    .map(([sel, key]) => ({ el: document.querySelector(sel), key }))
    .filter((n) => n.el);

  /* The live, eased state — what the shader and the camera actually read. */
  const look = { ...LOOKS.hero };
  const blend = { ...LOOKS.hero };

  /* Blends between the two section looks the viewport currently sits between,
     measured off the sections' centres so the change lands mid-section rather
     than snapping at a boundary. */
  function sceneFor() {
    if (act === 'hero') return LOOKS.hero;
    if (act === 'rig') return LOOKS.rig;
    if (!LOOK_ORDER.length) return LOOKS.desk;

    const mid = window.innerHeight * 0.5;
    const centre = (n) => { const r = n.el.getBoundingClientRect(); return r.top + r.height * 0.5; };

    if (centre(LOOK_ORDER[0]) >= mid) return LOOKS[LOOK_ORDER[0].key];
    for (let i = 0; i < LOOK_ORDER.length - 1; i++) {
      const a = centre(LOOK_ORDER[i]);
      const b = centre(LOOK_ORDER[i + 1]);
      if (b >= mid) {
        const t = smooth(clamp((mid - a) / Math.max(1, b - a), 0, 1));
        const A = LOOKS[LOOK_ORDER[i].key];
        const B = LOOKS[LOOK_ORDER[i + 1].key];
        LOOK_KEYS.forEach((k) => { blend[k] = lerp(A[k], B[k], t); });
        return blend;
      }
    }
    return LOOKS[LOOK_ORDER[LOOK_ORDER.length - 1].key];
  }
  let p = 0;      // progress through the equipment rig
  let hp = 0;     // progress through the hero act
  let act = 'hero';
  let running = true;
  let raf = 0;
  let lastIdx = -1;
  const clock = new THREE.Clock();

  const devP = (() => {
    const v = new URLSearchParams(location.search).get('tp');
    return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && v !== null
      ? clamp(parseFloat(v) || 0, 0, 1) : null;
  })();

  const devH = (() => {
    const v = new URLSearchParams(location.search).get('hp');
    return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && v !== null
      ? clamp(parseFloat(v) || 0, 0, 1) : null;
  })();

  function readScroll() {
    const y = window.scrollY;

    if (heroEl) {
      /* The act ends where the dispatch desk starts climbing into frame, not at
         the bottom of the stage. The desk is pulled up over the stage with a
         negative margin, and that overlap is the beat where the mark just sits
         there, solid, while the desk rises over it. Derived from the live
         layout so the CSS owns how much overlap there is. */
      const climbAt = deskEl ? deskEl.offsetTop : heroEl.offsetTop + heroEl.offsetHeight;
      const hspan = Math.max(1, climbAt - window.innerHeight - heroEl.offsetTop);
      hp = devH !== null ? devH : clamp((y - heroEl.offsetTop) / hspan, 0, 1);
    } else hp = 1;

    if (section) {
      const span = Math.max(1, section.offsetHeight - window.innerHeight);
      p = devP !== null ? devP : clamp((y - section.offsetTop) / span, 0, 1);
    }

    /* Which act owns the camera. Decided from whether each section is actually
       on screen, not from offset arithmetic — the canvas is page-fixed, so if
       this falls out of sync the truck shows through the content sections. */
    const onScreen = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    };
    if (devP !== null) act = 'rig';
    else if (devH !== null) act = 'hero';
    /* No `hp < 1` here on purpose: hp saturates as soon as the desk begins its
       climb, and the mark has to stay on screen underneath it until the stage
       has actually scrolled away. */
    else if (onScreen(heroEl)) act = 'hero';
    else if (onScreen(section)) act = 'rig';
    /* Everywhere else the light corridor keeps running behind the page — the
       rig itself is gone, so sections read as depth rather than as slabs. The
       content sections are translucent over it. */
    else act = 'flow';

    onProgress(hp, act);

    /* Draw straight off the scroll event. A scroll-scrubbed shot should not
       depend on the animation loop being alive at the right moment — on a
       throttled or backgrounded tab rAF can stall for seconds, which strands
       the burst mid-sequence. Coalesced so a fast scroll still draws once
       per frame. */
    if (!drawQueued) {
      drawQueued = true;
      requestAnimationFrame(() => { drawQueued = false; });
      draw();
    }
  }

  function onResize() {
    camera.aspect = viewW() / viewH();
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
    renderer.setSize(viewW(), viewH());
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
    composer.setSize(viewW(), viewH());
    bloom.setSize(viewW(), viewH());
    readScroll();
  }

  const target = {};
  /* Centred on the tractor rather than the whole rig, so the cab clears the
     equipment card on the right and the trailer runs off to the left. */
  const lookAt = new THREE.Vector3(5, 3.6, 0);
  const camOff = new THREE.Vector3();

  /* Camera placement lives outside the frame loop so setup can call it as well.
     Leaving it loop-only meant that if the very first animation frame was
     delayed — a backgrounded tab, a throttled preview — the camera sat at the
     origin, inside the truck, and the section rendered as an empty page. */

  /* ---------------------------------------------------------------------- */
  const cq = new THREE.Quaternion();
  const cax = new THREE.Vector3();
  const cpos = new THREE.Vector3();
  const cvec = new THREE.Vector3();

  function runHero(t0) {
    const drive  = smooth(clamp(hp / H.driveEnd, 0, 1));
    const brace  = smooth(clamp((hp - H.swingEnd) / (H.braceEnd - H.swingEnd), 0, 1));
    const impact = smooth(clamp((hp - H.braceEnd) / (H.impactEnd - H.braceEnd), 0, 1));
    const burst  = clamp((hp - H.impactEnd) / (H.shatterEnd - H.impactEnd), 0, 1);
    const form   = smooth(clamp((hp - H.shatterEnd) / (H.formEnd - H.shatterEnd), 0, 1));
    const spin   = smooth(clamp((hp - H.formEnd) / (H.spinEnd - H.formEnd), 0, 1));
    const solid  = smooth(clamp((hp - H.spinEnd) / (1 - H.spinEnd), 0, 1));

    /* The cab points +X, so the rig has to travel +X. Running it from +17 to 0
       moved it backwards down the road while facing forwards. */
    truck.position.x = lerp(-24, 0, drive);

    /* Doors stay SHUT for the whole run-up. They are the trigger, so they only
       move on impact — open from the start and there is no accident, just a
       truck that was already broken. */
    /* Signs swapped: these were swinging INTO the trailer. doorL hinges at
       z +1.72 with its free edge inboard, so a POSITIVE turn about Y carries
       that edge back past the rear face — which is the way barn doors on a van
       actually open. doorR mirrors it. */
    doorL.rotation.y = impact * 2.4;
    doorR.rotation.y = -impact * 2.4;

    const squat = brace * 0.5;
    const kick = impact * (1 - impact) * 4;
    tractor.position.y = -squat * 0.5 + Math.sin(t0 * 38) * 0.09 * kick;
    trailer.position.y = trailerDrop - squat + Math.sin(t0 * 31) * 0.11 * kick;
    tractor.rotation.z = Math.sin(t0 * 44) * 0.022 * kick;

    /* Past the impact the solid rig is gone and the debris is the truck. */
    const gone = burst > 0.002;
    solidParts.forEach((m) => { m.visible = !gone; });

    logoGroup.quaternion.copy(camera.quaternion);
    logoGroup.rotateY(Math.PI * 2 * (1 - spin));
    logoGroup.scale.setScalar(lerp(1.5, 1.0, spin));
    logoGroup.updateMatrixWorld(true);

    logoPlane.visible = solid > 0.003;
    logoMat.opacity = solid;

    shards.visible = markReady && gone && solid < 0.997;
    if (!shards.visible) return;

    shardMat.emissiveIntensity = 1.1 * (1 - smooth(clamp((burst - 0.1) / 0.45, 0, 1))) + 0.04;

    for (let i = 0; i < PN; i++) {
      const bi = clamp((burst - sDelay[i]) / (1 - sDelay[i]), 0, 1);
      const fly = 1 - Math.pow(1 - Math.min(1, bi * 1.35), 3);

      const fx = sStart[i * 3]     + sVel[i * 3]     * 30 * fly;
      const fy = sStart[i * 3 + 1] + sVel[i * 3 + 1] * 15 * fly - fly * fly * 5.5;
      const fz = sStart[i * 3 + 2] + sVel[i * 3 + 2] * 18 * fly;

      cvec.set(sWord[i * 3], sWord[i * 3 + 1], sWord[i * 3 + 2]).applyMatrix4(logoGroup.matrixWorld);

      cpos.set(
        fx + (cvec.x - fx) * form,
        fy + (cvec.y - fy) * form,
        fz + (cvec.z - fz) * form
      );

      cax.set(sAxis[i * 3], sAxis[i * 3 + 1], sAxis[i * 3 + 2]);
      cq.setFromAxisAngle(cax, sSpin[i] * bi * 5 * (1 - form));

      dummy.position.copy(cpos);
      dummy.quaternion.copy(cq);
      dummy.scale.setScalar(Math.max(0.0001, sScale[i] * (1 - solid)));
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
  }

  function placeCamera() {
    /* Portrait dolly-back. Capped at 2.6 the phone pulled so far out that the
       rig became a toy in the middle of an empty field — on a tall screen it is
       better to crop the trailer's tail than to shrink the whole shot. */
    const fit = clamp(1.55 / camera.aspect, 1, 1.85);

    if (act === 'hero') {
      const k = sampleHero(hp);
      truck.rotation.y = 0;
      lookAt.set(k.look[0], k.look[1], k.look[2]);
      camOff.set(k.cam[0] - k.look[0], k.cam[1] - k.look[1], k.cam[2] - k.look[2]).multiplyScalar(fit);
      camera.position.copy(lookAt).add(camOff);
      camera.fov = k.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(lookAt);
      return;
    }

    if (act === 'flow') {
      /* Looking along the corridor but off-axis: dead-on, threads travelling
         at the lens foreshorten into dots instead of raking across frame.
         A slow drift keeps it alive without pulling the eye off the copy. */
      const d = uTime * 0.16;
      lookAt.set(look.lx, look.ly + Math.sin(d) * 0.7, look.lz + Math.sin(d * 0.6) * 3);
      /* Same dolly-back trick the other acts use: on a narrow viewport pull the
         camera along its own offset rather than widening the lens, so the
         perspective on the strands does not change with the window. */
      camOff.set(look.cx + Math.sin(d * 0.8) * 2, look.cy + Math.cos(d * 0.7) * 0.8, look.cz)
        .multiplyScalar(fit);
      camera.position.copy(lookAt).add(camOff);
      camera.fov = look.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(lookAt);
      return;
    }

    truck.rotation.y = lerp(-0.14, 0.16, p);
    camOff.set(
      Math.sin(cur.camAng) * cur.camDist,
      cur.camY,
      Math.cos(cur.camAng) * cur.camDist
    ).multiplyScalar(fit);
    lookAt.set(cur.lookX, cur.lookY, 0);
    camera.position.copy(lookAt).add(camOff);
    camera.fov = 34;
    camera.updateProjectionMatrix();
    camera.lookAt(lookAt);
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    uTime += dt;

    // which two configurations are we between?
    const f = p * (EQUIP.length - 1);
    const i = Math.min(EQUIP.length - 2, Math.floor(f));
    const t = smooth(clamp(f - i, 0, 1));
    FIELDS.forEach((k) => { target[k] = lerp(EQUIP[i][k], EQUIP[i + 1][k], t); });

    // devP pins one configuration for inspection, so snap rather than ease into
    // it — easing at a throttled frame rate takes a minute to settle.
    const e = (reduced || devP !== null) ? 1 : 1 - Math.pow(0.002, dt);
    FIELDS.forEach((k) => { cur[k] = lerp(cur[k], target[k], e); });
    apply(cur);

    const idx = Math.round(f);
    if (idx !== lastIdx) { lastIdx = idx; onEquip(idx, EQUIP[idx]); }

    /* ---- everything that makes it read as moving ---- */
    const t0 = uTime;
    // Wheels turn at road speed; the tyre radius is 1.45, so this is honest.
    const roll = t0 * SPEED / 1.45;
    for (const w of wheels) w.rotation.z = -roll;

    // Road slides under it. Same clock, so dashes and wheels agree.
    /* Increasing offset pulls the surface toward -X — against the direction of
       travel. Negative made the tarmac run the same way as the truck, which
       read as rolling backwards. */
    roadTex.offset.x = (t0 * SPEED) / 19;
    /* 520 units of plane across 14 repeats is one tile every 37.1, so this puts
       the verge on exactly the same ground speed as the tarmac. Left static it
       read as the trees skating over a frozen field. */
    /* One map now, so nothing can fall out of step with it. */
    const gOff = (t0 * SPEED) / 11.8;
    groundTex.offset.x = gOff;

    /* Trees run the other way to the texture offset — the surface is pulled
       toward -X, so scenery standing on it has to travel -X too. Skipped until
       the generator has finished growing them. */
    /* Trees run the other way to the texture offset — the surface is pulled
       toward -X, so scenery standing on it has to travel -X too. Skipped until
       the generator has finished growing them. */
    if (treesReady) {
      const wrap = (v, m) => ((v % m) + m) % m;
      for (let i = 0; i < TREES; i++) {
        const td = treeSeed[i];
        const x = wrap(td.phase - t0 * SPEED, TREE_SPAN) - TREE_SPAN * 0.5;
        dummy.position.set(x, 0, td.z);
        dummy.rotation.set(0, td.spin, 0);
        dummy.scale.setScalar(td.scale * treeNorm[td.species]);
        dummy.updateMatrix();
        /* Branches and leaves are separate meshes of the same tree, so both
           take the identical transform. */
        treeSpecies[td.species].forEach((m) => m.setMatrixAt(td.idx, dummy.matrix));
      }
      treeMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    }

    // Suspension: a small, fast bob plus a slower roll. Without this the truck
    // sits unnaturally still while the world moves past it.
    const bob = Math.sin(t0 * 7.1) * 0.045 + Math.sin(t0 * 3.3) * 0.03;
    tractor.position.y = bob;
    trailer.position.y = trailerDrop + bob * 0.55;
    /* Axles hold station while the bodies bob on them — which is what a
       suspension does, and also stops the tyres being pushed down through the
       road surface at the bottom of every cycle. */
    steer.position.y = 1.47 - bob;
    drive.position.y = -bob;
    bogie.position.y = -(trailerDrop + bob * 0.55);
    tractor.rotation.z = Math.sin(t0 * 2.7) * 0.004;

    /* ---- camera: each equipment type gets its own shot ---- */
    /* The angle is measured off the +Z axis so the camera stays to the SIDE.
       Swinging round +X would stare at the grille and hide the trailer, which
       is the one thing that distinguishes every configuration. */
    draw();
  }

  let drawQueued = false;

  function draw() {
    const t0 = uTime;
    placeCamera();

    /* The rig now carries every section, not just its own two acts — the
       corridor it used to hand over to is gone. */
    truck.visible = true;

    if (act === 'hero') {
      runHero(t0);
    } else {
      // outside the hero act the rig is whole again
      truck.position.x = 0;
      doorL.rotation.y = 0; doorR.rotation.y = 0;
      solidParts.forEach((m) => { m.visible = true; });
      shards.visible = false;
      logoPlane.visible = false;
    }

    /* Bloom exists for the wordmark alone now that the strands are gone, and a
       full-screen post pass is the single most expensive thing on a phone GPU.
       Below the threshold it is a pure cost, so weak hardware renders direct. */
    if (LOW) renderer.render(scene, camera);
    else composer.render();
  }

  let seenVisible = document.visibilityState === 'visible';
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) seenVisible = true;
    running = seenVisible ? !document.hidden : true;
    if (running) clock.getDelta();
  });

  /* Every mesh that IS the truck, so the shatter can hide the whole rig at once.
     Built once, here — inside onResize it became a local of that function
     (invisible to runHero) and re-sampled the shards on every resize. */
  const solidParts = [];
  /* Scenery is parented to the same group so it scrolls and hides with the
     road, but it is emphatically NOT part of the rig: left in, the trees and
     the ground would vanish at the moment of impact and seed green shards into
     the debris. */
  const scenery = new Set([road, shadow, ground]);
  /* treeMeshes arrive async; solidParts is captured once, so they are never in it. */
  truck.traverse((o) => { if (o.isMesh && !scenery.has(o)) solidParts.push(o); });
  /* Anything added after this point — the generated trees and the grass — is
     scenery by definition: solidParts is captured once, so late arrivals are
     never part of the rig and never shatter. */
  seedShards();
  buildMark();

  readScroll();
  FIELDS.forEach((k) => { cur[k] = EQUIP[Math.min(EQUIP.length - 1, Math.round(p * (EQUIP.length - 1)))][k]; });
  apply(cur);
  draw();
  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', onResize);
  raf = requestAnimationFrame(frame);

  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.__rai = { renderer, scene, camera, truck, apply, EQUIP };
  }

  return {
    ok: true,
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('resize', onResize);
      pmrem.dispose(); renderer.dispose();
    },
  };
}
