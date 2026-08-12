/**
 * Rai Logistics — site content.
 *
 * Everything a non-developer would change lives here. Copy is taken verbatim
 * from railogistics.us so the rebuild says exactly what the live site says.
 * This is a straight port of the old app/config.php; the shapes are unchanged
 * so the markup that consumes them did not have to be rethought.
 */

export const SITE = {
  name: 'Rai Logistics',
  tagline: 'Truck dispatch that actually picks up.',
  phone: '+1 (307) 303-9797',
  phoneHref: '+13073039797',
  email: 'sam@railogistics.us',
  address: '312 W 2nd St, Ste 5083, Casper, WY 82601',
  hours: 'Monday – Saturday, 8:00 AM – 6:00 PM CST',
  legal:
    'Rai Logistics provides dispatch services. We are not a motor carrier or freight broker. Carriers remain responsible for compliance and maintaining operating authority.',
  company: 'A Rai Technologies LLC company.',
} as const;

export const PAGE_TITLE = `${SITE.name} — Truck Dispatch for Owner-Operators`;
export const PAGE_DESC =
  'Rai Logistics is the dispatch partner for owner-operators who are tired of call centers, hidden fees, and voicemail. One dedicated dispatcher. One phone number.';

/* Cache-buster for the static CSS and JS. PHP derived this from filemtime;
   here it is fixed at build time — the commit Vercel is building, or the build
   timestamp locally. Either way it changes exactly when a deploy does, which
   is the only thing the old filemtime version was really tracking. */
export const ASSET_V =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ?? String(Date.now());

export const BUILD_YEAR = new Date().getFullYear();

export const NAV: ReadonlyArray<[label: string, href: string]> = [
  ['Services', '#services'],
  ['Equipment', '#rig'],
  ['How it works', '#process'],
  ['Pricing', '#pricing'],
  ['Reviews', '#reviews'],
  ['FAQ', '#faq'],
];

export const HERO_POINTS = [
  'No setup fees',
  'Month-to-month',
  'Dedicated dispatcher',
  'All 48 states',
];

/* Live-load ticker in the hero panel. */
export const LOADS = [
  { equip: 'Dry Van', from: 'Dallas, TX', to: 'Chicago, IL', rate: '$3,180' },
  { equip: 'Reefer', from: 'Atlanta, GA', to: 'Miami, FL', rate: '$1,940' },
  { equip: 'Flatbed', from: 'Phoenix, AZ', to: 'Denver, CO', rate: '$2,410' },
  { equip: 'Box Truck', from: 'LA, CA', to: 'Salt Lake, UT', rate: '$2,650' },
];

export const STATS = [
  { n: '48', l: 'Hour setup' },
  { n: '48', l: 'States covered' },
  { n: '5', l: 'Equipment types' },
  { n: '6', l: 'Days a week' },
];

export type IconName =
  | 'chart' | 'box' | 'phone' | 'route' | 'doc' | 'clock'
  | 'check' | 'arrow' | 'call' | 'bolt' | 'truck';

export const SERVICES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'chart', title: 'Rate Negotiation', body: 'We fight for the best rates on every load, ensuring you get paid what your work is worth.' },
  { icon: 'box', title: 'Load Booking', body: 'From load boards to direct broker relationships, we find and secure the best freight for your equipment.' },
  { icon: 'phone', title: 'Broker Communication', body: 'We handle all broker and shipper communications, rate confirmations, and negotiations.' },
  { icon: 'route', title: 'Route & Lane Strategy', body: 'Strategic lane planning to maximize miles, minimize deadhead, and boost your weekly gross.' },
  { icon: 'doc', title: 'Paperwork Support', body: 'From rate confirmations to BOLs, your documentation is always in order.' },
  { icon: 'clock', title: 'Scheduling & Follow-ups', body: 'Appointment scheduling, check calls, and proactive communication to keep loads moving.' },
];

/* Equipment order MUST match EQUIP in public/assets/js/truck.js — the 3D rig
   scrubs through them in this order and the captions are driven by index. */
export const EQUIPMENT = [
  { id: 'dry-van', name: 'Dry Vans', rate: '5%', body: 'Expert dispatch for dry van carriers with access to high-paying freight.', points: ['Coast-to-coast lanes', 'Consistent freight', 'Rate negotiation expertise'] },
  { id: 'reefer', name: 'Reefers', rate: '5%', body: 'Temperature-controlled freight with time-sensitive load expertise.', points: ['Temp-controlled loads', 'Top produce lanes', 'Time-critical shipments'] },
  { id: 'flatbed', name: 'Flatbeds', rate: '5%', body: 'Dedicated dispatching for flatbed operators with specialized load matching.', points: ['Specialized cargo', 'High-paying rates', 'Equipment-specific matching'] },
  { id: 'box-truck', name: 'Box Trucks', rate: '7%', body: 'Specialized dispatch for box truck operations, from local deliveries to long-haul routes.', points: ['Local & regional loads', 'High-volume opportunities', 'Flexible scheduling'] },
  { id: 'power-only', name: 'Power Only', rate: '6%', body: 'Drop-and-hook dispatch with access to dedicated trailer pools.', points: ['Drop-and-hook freight', 'Dedicated trailer pools', 'Reduced detention time'] },
];

export const PROCESS = [
  { n: '01', title: 'Quick Setup Call', body: "Call us and we'll gather your MC, insurance, and lane preferences." },
  { n: '02', title: 'Dispatch & Negotiation', body: 'Your dedicated dispatcher finds loads, negotiates rates, and books freight aligned with your goals.' },
  { n: '03', title: 'Confirmations & Paperwork', body: 'We handle rate confirmations, broker communication, and ensure documentation is complete.' },
  { n: '04', title: 'Weekly Optimization', body: 'We continuously analyze routes and rates to find opportunities to grow your earnings.' },
];

export const COMPARE = [
  { f: 'Setup fees', rai: 'None', them: '$200–500' },
  { f: 'Contract terms', rai: 'Month-to-month', them: '6–12 months' },
  { f: 'Dedicated dispatcher', rai: 'Same person, every load', them: 'Rotating call center' },
  { f: 'After-hours support', rai: 'Yes', them: 'Voicemail only' },
  { f: 'Detention claims', rai: 'Always handled', them: 'On request' },
  { f: 'Box truck dispatch', rai: 'Yes — 7%', them: 'Rarely' },
  { f: 'Direct line to owner', rai: 'Yes', them: 'Never' },
];

/* Initials for the review avatars. Derived from the name we already show, so
   it invents nothing about the person. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
}

export const REVIEWS = [
  { n: 'Marcus Johnson', m: 'Dry Van, Atlanta, GA', q: 'Switched to Rai Logistics three months ago and my weekly gross went up noticeably. Their rate negotiation is top-notch and Sam picks up the phone.' },
  { n: 'David Chen', m: 'Flatbed, Los Angeles, CA', q: 'Finally found a dispatch service that understands flatbed. They consistently match loads to my equipment perfectly.' },
  { n: 'Robert Williams', m: 'Reefer, Houston, TX', q: 'The team keeps me moving with quality reefer loads. No more sitting at truck stops waiting.' },
  { n: 'James Anderson', m: 'Box Truck, Chicago, IL', q: 'Best decision I made for my box truck business. Professional service — they always answer.' },
  { n: 'Michael Thompson', m: 'Dry Van, Phoenix, AZ', q: 'Their lane strategy cut my deadhead miles noticeably. Making more while driving less empty.' },
  { n: 'Anthony Davis', m: 'Flatbed, Dallas, TX', q: 'Transparent pricing and no hidden fees. What you see is what you get.' },
];

export const FAQ = [
  { q: 'How fast can I get dispatched?', a: 'Most carriers are moving within 24–48 hours. We need your MC authority, certificate of insurance, and a signed dispatch agreement to get started.' },
  { q: 'Are there setup fees or contracts?', a: 'No setup fees and no long-term contract. We work month-to-month — if we are not earning our percentage, you can leave.' },
  { q: 'What do you charge?', a: 'A flat percentage of gross per load: 5% for dry van, reefer and flatbed, 6% for power only, and 7% for box trucks. Nothing else, and nothing hidden.' },
  { q: 'Will I get the same dispatcher every time?', a: 'Yes. You get one dedicated dispatcher and a direct number — not a rotating call centre and not a voicemail box.' },
  { q: 'Do you handle detention and paperwork?', a: 'Always. We file detention claims as a matter of course, handle rate confirmations and BOLs, and chase brokers so you do not have to.' },
  { q: 'Do you dispatch box trucks?', a: 'Yes — box trucks are a core part of what we do, at 7%. Most dispatchers will not touch them.' },
];
