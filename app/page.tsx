import {
  COMPARE, EQUIPMENT, FAQ, HERO_POINTS, LOADS, PROCESS, REVIEWS,
  SERVICES, SITE, STATS, initials,
} from '@/lib/site';
import Icon from './components/Icon';
import ServicePreview from './components/ServicePreview';
import ProcessSample from './components/ProcessSample';

export default function Home() {
  return (
    <>
      {/* ===================== HERO ACT (3D, scroll-driven) =====================
          Tall section with a pinned panel. Scrolling drives one continuous shot:
          the rig runs down the road right to left, the camera swings behind it, the
          load builds, the doors blow open, and the freight that bursts out becomes
          the Rai Logistics mark. Copy resolves only once the mark is solid. */}
      <section className="stage" id="heroStage">
        <div className="stage-pin" id="stagePin">
          {/* Nothing is drawn over this act. The mark you see at the end is rendered
              in WebGL; this heading carries the same words for search engines and
              screen readers, and becomes visible if WebGL is unavailable. */}
          <h1 className="stage-title" id="heroTitle">
            Rai <b>Logistics</b>
            <span>Truck dispatch that actually picks up</span>
          </h1>
          <div className="stage-cue" id="stageCue" aria-hidden="true">
            <span />
            Scroll
          </div>
        </div>
      </section>

      {/* ===================== DISPATCH DESK =====================
          The headline and CTAs live in the hero act above; repeating them here gave
          the page two <h1>s saying the same thing. This section keeps only what the
          hero cannot show: who you are dealing with, and what is moving right now. */}
      <section className="hero" id="desk">
        <div className="shell hero-grid">
          <div className="hero-copy rv">
            <span className="pill">
              <Icon name="bolt" /> Dispatched in 24–48 hrs
            </span>
            <h2 className="h-hero">
              Truck dispatch that actually <em>picks up.</em>
            </h2>
            <p className="lede">
              Rai Logistics is the dispatch partner for owner-operators who are tired of call
              centers, hidden fees, and voicemail. One dedicated dispatcher. One phone number.
              One paycheck growing every week.
            </p>
            <div className="hero-cta">
              <a className="btn btn-primary btn-lg" href={`tel:${SITE.phoneHref}`}>
                <Icon name="call" /> {SITE.phone}
              </a>
              <a className="btn btn-ghost btn-lg" href="#pricing">
                See pricing <Icon name="arrow" />
              </a>
            </div>
            <ul className="ticks">
              {HERO_POINTS.map((p) => (
                <li key={p}>
                  <Icon name="check" />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <aside className="desk">
            <div className="desk-top">
              <span className="desk-mark">
                <Icon name="truck" />
              </span>
              <div>
                <span className="desk-kicker">Live now</span>
                <b>Dispatch desk</b>
              </div>
              <span className="desk-online">
                <i />
                Online
              </span>
            </div>
            <div className="desk-loads">
              {LOADS.map((l) => (
                <div className="load" key={`${l.from}-${l.to}`}>
                  <span className="load-eq">{l.equip}</span>
                  <b>
                    {l.from} <i>→</i> {l.to}
                  </b>
                  <span className="load-rate">{l.rate}</span>
                </div>
              ))}
            </div>
            <a className="desk-sam" href={`tel:${SITE.phoneHref}`}>
              <div>
                <span>Talk to Sam</span>
                <b>Founder &amp; lead dispatcher</b>
              </div>
              <span className="btn btn-primary btn-sm">
                <Icon name="call" /> Call
              </span>
            </a>
          </aside>
        </div>
      </section>

      {/* ===================== STATS ===================== */}
      <section className="strip">
        <div className="shell stat-row">
          {STATS.map((s) => (
            <div className="stat" key={s.l}>
              <b>{s.n}</b>
              <span>{s.l}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ===================== SERVICES ===================== */}
      <section className="band" id="services">
        <div className="shell">
          <div className="head rv">
            <span className="eyebrow">What we do</span>
            <h2>Everything except the driving.</h2>
            <p className="lede">
              Six things we take off your plate so you can keep the wheels turning.
            </p>
          </div>
          {/* Six cards of prose told you nothing about what the work looks like.
              Picking a service now shows the actual artefact it produces. */}
          <div className="svc rv" id="svc">
            <div className="svc-rail" role="tablist" aria-label="What we do">
              {SERVICES.map((s, i) => (
                <button
                  key={s.title}
                  className={`svc-tab${i === 0 ? ' on' : ''}`}
                  role="tab"
                  id={`svc-tab-${i}`}
                  aria-controls={`svc-panel-${i}`}
                  aria-selected={i === 0 ? 'true' : 'false'}
                  data-svc={i}
                >
                  <span className="ico">
                    <Icon name={s.icon} />
                  </span>
                  <span className="svc-tx">
                    <b>{s.title}</b>
                    <i>{s.body}</i>
                  </span>
                  <span className="svc-bar" aria-hidden="true" />
                </button>
              ))}
            </div>

            <div className="svc-stage">
              {SERVICES.map((s, i) => (
                <div
                  key={s.title}
                  className={`svc-panel${i === 0 ? ' on' : ''}`}
                  role="tabpanel"
                  id={`svc-panel-${i}`}
                  aria-labelledby={`svc-tab-${i}`}
                  hidden={i !== 0}
                >
                  <ServicePreview i={i} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================== THE RIG (3D, scroll-driven) =====================
          Tall section, pinned panel. Scrolling reconfigures one tractor through all
          five equipment types; the caption is swapped by truck.js via onEquip. */}
      <section className="rig" id="rig">
        <div className="rig-pin">
          <div className="shell rig-ui">
            <div className="rig-head">
              <span className="eyebrow">Equipment</span>
              <h2>Five ways we keep you loaded.</h2>
            </div>

            <div className="rig-cards">
              {EQUIPMENT.map((q, i) => (
                <article className={`eq${i === 0 ? ' on' : ''}`} data-eq={i} key={q.id}>
                  <div className="eq-top">
                    <h3>{q.name}</h3>
                    <span className="eq-rate">{q.rate}</span>
                  </div>
                  <p>{q.body}</p>
                  <ul>
                    {q.points.map((pt) => (
                      <li key={pt}>
                        <Icon name="check" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <div className="rig-dots" id="rigDots" aria-hidden="true">
              {EQUIPMENT.map((q, i) => (
                <button data-eq={i} className={i === 0 ? 'on' : undefined} key={q.id}>
                  {q.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================== PROCESS ===================== */}
      <section className="band" id="process">
        <div className="shell">
          <div className="head rv">
            <span className="eyebrow">How it works</span>
            <h2>From first call to first load.</h2>
          </div>
          {/* Each step carries the artefact it produces, so the sequence shows the
              work rather than only naming it. */}
          <div className="steps">
            {PROCESS.map((s, i) => (
              <article className={`step rv rv-d${i + 1}`} key={s.n}>
                <div className="step-copy">
                  <span className="step-n">{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
                <div className="step-sample">
                  <ProcessSample i={i} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== PRICING / COMPARISON ===================== */}
      <section className="band alt" id="pricing">
        <div className="shell">
          <div className="head rv">
            <span className="eyebrow">Pricing</span>
            <h2>A flat percentage. Nothing else.</h2>
            <p className="lede">
              No setup fee, no monthly minimum, no contract. If we are not earning it, you leave.
            </p>
          </div>

          <div className="rates rv">
            {EQUIPMENT.map((q) => (
              <div className="rate" key={q.id}>
                <b>{q.rate}</b>
                <span>{q.name}</span>
              </div>
            ))}
          </div>

          {/* A percentage means nothing until you see it applied to a real week. */}
          <div className="settle rv">
            <div className="settle-head">
              <b>Sample week — dry van, 5%</b>
              <span>Mon 04 – Sat 09</span>
            </div>
            <ul className="settle-loads">
              <li>
                <span>Dallas, TX → Chicago, IL</span>
                <i>968 mi</i>
                <b>$3,180</b>
              </li>
              <li>
                <span>Chicago, IL → Nashville, TN</span>
                <i>472 mi</i>
                <b>$1,540</b>
              </li>
              <li>
                <span>Nashville, TN → Atlanta, GA</span>
                <i>250 mi</i>
                <b>$920</b>
              </li>
              <li>
                <span>Atlanta, GA → Dallas, TX</span>
                <i>1,250 mi</i>
                <b>$3,000</b>
              </li>
            </ul>
            <div className="settle-sum">
              <div>
                <span>Gross</span>
                <b>$8,640</b>
              </div>
              <div className="fee">
                <span>Dispatch fee · 5%</span>
                <b>−$432</b>
              </div>
              <div className="net">
                <span>Yours</span>
                <b>$8,208</b>
              </div>
            </div>
            <p className="settle-note">
              No setup fee, no monthly minimum, no percentage of your fuel surcharge. The
              only line we take is the one above. Figures are an illustration of a typical
              week, not a guarantee — your lanes and rates will differ.
            </p>
          </div>

          <div className="compare rv">
            <div className="cmp-head">
              <span />
              <b className="is-rai">Rai Logistics</b>
              <b>Average dispatcher</b>
            </div>
            {COMPARE.map((c) => (
              <div className="cmp-row" key={c.f}>
                <span>{c.f}</span>
                <b className="is-rai">
                  <Icon name="check" />
                  {c.rai}
                </b>
                <b>{c.them}</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== REVIEWS ===================== */}
      <section className="band" id="reviews">
        <div className="shell">
          <div className="head rv">
            <span className="eyebrow">Drivers</span>
            <h2>What owner-operators say.</h2>
          </div>
          {/* A slider rather than a static grid: six at once is a wall, and the ones
              at the bottom never get read. Native scroll-snap, so swipe and trackpad
              work without a line of JS behind them. */}
          <div className="rev rv" id="rev">
            <div
              className="rev-track"
              id="revTrack"
              tabIndex={0}
              role="group"
              aria-label="Driver reviews, scrollable"
            >
              {REVIEWS.map((r) => (
                <figure className="rev-card" key={r.n}>
                  <span className="rev-mark" aria-hidden="true">
                    ”
                  </span>
                  <blockquote>{r.q}</blockquote>
                  <figcaption>
                    <span className="rev-av" aria-hidden="true">
                      {initials(r.n)}
                    </span>
                    <span className="rev-who">
                      <b>{r.n}</b>
                      <i>{r.m}</i>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="rev-foot">
              <div className="rev-rail" aria-hidden="true">
                <i id="revThumb" />
              </div>
              <div className="rev-nav">
                <button
                  className="rev-btn"
                  id="revPrev"
                  aria-label="Previous review"
                  aria-controls="revTrack"
                >
                  <Icon name="arrow" />
                </button>
                <button
                  className="rev-btn"
                  id="revNext"
                  aria-label="Next review"
                  aria-controls="revTrack"
                >
                  <Icon name="arrow" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FAQ ===================== */}
      <section className="band alt" id="faq">
        <div className="shell">
          <div className="head rv">
            <span className="eyebrow">Questions</span>
            <h2>Before you call.</h2>
          </div>
          <div className="faq">
            {FAQ.map((f, i) => (
              <details className="qa rv" open={i === 0} key={f.q}>
                <summary>
                  {f.q}
                  <span className="pm" />
                </summary>
                <div className="ans">{f.a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== CTA ===================== */}
      <section className="cta">
        <div className="shell rv">
          <img
            className="cta-mark"
            src="/assets/img/logo-180.png"
            alt=""
            width={72}
            height={64}
            loading="lazy"
          />
          <h2>
            One dispatcher. One number.
            <br />
            <em>One paycheck growing every week.</em>
          </h2>
          <div className="hero-cta">
            <a className="btn btn-primary btn-lg" href={`tel:${SITE.phoneHref}`}>
              <Icon name="call" /> {SITE.phone}
            </a>
            <a className="btn btn-line btn-lg" href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>
          </div>
          <p className="cta-hours">{SITE.hours}</p>
        </div>
      </section>
    </>
  );
}
