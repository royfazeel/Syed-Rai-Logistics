import Icon from './Icon';

/**
 * Realistic previews for the services section.
 *
 * Each service gets a mock of the actual artefact the customer would see — a
 * negotiation thread, a load board, a paperwork checklist — rather than another
 * paragraph describing it. The numbers are illustrative and the broker names are
 * invented; nothing here is a record of a real load.
 *
 * Index order MUST match SERVICES in lib/site.ts.
 */
export default function ServicePreview({ i }: { i: number }) {
  switch (i) {
    /* ---- 0. Rate Negotiation ------------------------------------------ */
    case 0:
      return (
        <>
          <div className="pv-head">
            <span className="pv-dot" />
            <b>Dallas, TX → Chicago, IL</b>
            <span className="pv-meta">968 mi · Dry Van</span>
          </div>
          <div className="pv-thread">
            <div className="msg them">
              <span className="msg-who">Broker</span>
              <p>
                Got a load ready for pickup tomorrow. Best I can do is <b>$2,400</b>.
              </p>
            </div>
            <div className="msg us">
              <span className="msg-who">Rai Logistics</span>
              <p>
                Lane&apos;s running $3.05/mi all week and you need it covered today.{' '}
                <b>$3,200</b> and my driver is on it in the morning.
              </p>
            </div>
            <div className="msg them">
              <span className="msg-who">Broker</span>
              <p>
                Meet me at <b>$3,180</b> and it&apos;s yours.
              </p>
            </div>
          </div>
          <div className="pv-result">
            <div>
              <span>Booked at</span>
              <b>$3,180</b>
            </div>
            <div>
              <span>Per mile</span>
              <b>$3.28</b>
            </div>
            <div className="up">
              <span>Over first offer</span>
              <b>+$780</b>
            </div>
          </div>
        </>
      );

    /* ---- 1. Load Booking ---------------------------------------------- */
    case 1:
      return (
        <>
          <div className="pv-head">
            <span className="pv-dot" />
            <b>Load board</b>
            <span className="pv-meta">Matched to your truck · 4 of 61 shown</span>
          </div>
          <div className="pv-table" role="table">
            <div className="pv-tr pv-th" role="row">
              <span>Lane</span>
              <span>Miles</span>
              <span>Rate</span>
              <span>RPM</span>
              <span />
            </div>
            <div className="pv-tr is-won" role="row">
              <span>
                <b>Dallas, TX → Chicago, IL</b>
                <i>Dry Van · Tomorrow 08:00</i>
              </span>
              <span>968</span>
              <span>
                <b>$3,180</b>
              </span>
              <span>$3.28</span>
              <span className="pv-chip on">Booked</span>
            </div>
            <div className="pv-tr" role="row">
              <span>
                <b>Atlanta, GA → Miami, FL</b>
                <i>Reefer · Thu 06:00</i>
              </span>
              <span>662</span>
              <span>
                <b>$1,940</b>
              </span>
              <span>$2.93</span>
              <span className="pv-chip">92% fit</span>
            </div>
            <div className="pv-tr" role="row">
              <span>
                <b>Phoenix, AZ → Denver, CO</b>
                <i>Flatbed · Fri 10:00</i>
              </span>
              <span>821</span>
              <span>
                <b>$2,410</b>
              </span>
              <span>$2.94</span>
              <span className="pv-chip">88% fit</span>
            </div>
            <div className="pv-tr is-dim" role="row">
              <span>
                <b>Houston, TX → Memphis, TN</b>
                <i>Dry Van · Sat 07:00</i>
              </span>
              <span>586</span>
              <span>$1,290</span>
              <span>$2.20</span>
              <span className="pv-chip off">Passed</span>
            </div>
          </div>
          <p className="pv-note">
            We pass on anything under your floor rate. You never see the noise.
          </p>
        </>
      );

    /* ---- 2. Broker Communication -------------------------------------- */
    case 2:
      return (
        <>
          <div className="pv-head">
            <span className="pv-dot" />
            <b>Your inbox, handled</b>
            <span className="pv-meta">Today · 0 calls for you</span>
          </div>
          <ul className="pv-list">
            <li>
              <span className="pv-av">MF</span>
              <div>
                <b>Midwest Freight Partners</b>
                <i>“Rate con attached — need signature by 4pm.”</i>
              </div>
              <span className="pv-chip on">Signed 11:42</span>
            </li>
            <li>
              <span className="pv-av">CS</span>
              <div>
                <b>Crossline Shippers</b>
                <i>“Dock is backed up, can he push to 09:30?”</i>
              </div>
              <span className="pv-chip on">Rescheduled</span>
            </li>
            <li>
              <span className="pv-av">NR</span>
              <div>
                <b>Northridge Logistics</b>
                <i>“Detention starts after 2 hrs, confirm arrival.”</i>
              </div>
              <span className="pv-chip">Detention filed</span>
            </li>
            <li>
              <span className="pv-av">VL</span>
              <div>
                <b>Vantage Load Group</b>
                <i>“Following up on last week&apos;s invoice.”</i>
              </div>
              <span className="pv-chip on">Paid</span>
            </li>
          </ul>
          <p className="pv-note">Four conversations, one morning. Your phone never rang.</p>
        </>
      );

    /* ---- 3. Route & Lane Strategy ------------------------------------- */
    case 3: {
      /* Stops sit ON the curve, so their coordinates are not free: the third is
         the midpoint of the trailing S segment, and the labels are pinned to the
         same percentages rather than spaced evenly. */
      const stops: [string, number, number][] = [
        ['Dallas', 18, 74],
        ['Chicago', 244, 24],
        ['Nashville', 366, 46],
        ['Atlanta', 502, 36],
      ];
      const d = 'M18 74 C 120 74, 140 24, 244 24 S 380 78, 502 36';
      const pct = (x: number) => `${Math.round((x / 520) * 100 * 100) / 100}%`;

      return (
        <>
          <div className="pv-head">
            <span className="pv-dot" />
            <b>This week&apos;s plan</b>
            <span className="pv-meta">Mon 04 – Sat 09</span>
          </div>
          <div className="pv-lane" aria-hidden="true">
            <svg viewBox="0 0 520 96">
              <path className="lane-road" d={d} />
              <path className="lane-run" d={d} />
              <g className="lane-stops">
                {stops.map(([n, x, y]) => (
                  <circle key={n} cx={x} cy={y} r="6" />
                ))}
              </g>
            </svg>
            <div className="lane-tags">
              {stops.map(([n, x], k) => (
                <span
                  key={n}
                  style={{ left: pct(x) }}
                  className={k === 0 ? 'is-first' : k === stops.length - 1 ? 'is-last' : ''}
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
          <div className="pv-result">
            <div>
              <span>Loaded miles</span>
              <b>2,940</b>
            </div>
            <div>
              <span>Deadhead</span>
              <b>
                210 <i>· 7%</i>
              </b>
            </div>
            <div className="up">
              <span>Projected gross</span>
              <b>$8,640</b>
            </div>
          </div>
          <p className="pv-note">
            Every load ends where the next one starts. That is the whole trick.
          </p>
        </>
      );
    }

    /* ---- 4. Paperwork Support ----------------------------------------- */
    case 4:
      return (
        <>
          <div className="pv-head">
            <span className="pv-dot" />
            <b>Load #RL-4471 · documents</b>
            <span className="pv-meta">Dallas → Chicago</span>
          </div>
          <ul className="pv-docs">
            <li className="done">
              <Icon name="check" />
              <div>
                <b>Rate confirmation</b>
                <i>Signed &amp; returned · 11:42</i>
              </div>
              <span className="pv-chip on">Done</span>
            </li>
            <li className="done">
              <Icon name="check" />
              <div>
                <b>Bill of lading</b>
                <i>Uploaded at pickup · 08:15</i>
              </div>
              <span className="pv-chip on">Done</span>
            </li>
            <li className="done">
              <Icon name="check" />
              <div>
                <b>Proof of delivery</b>
                <i>Signed by receiver · 16:03</i>
              </div>
              <span className="pv-chip on">Done</span>
            </li>
            <li className="wait">
              <span className="pv-spin" />
              <div>
                <b>Invoice to factoring</b>
                <i>Submitting now</i>
              </div>
              <span className="pv-chip">In progress</span>
            </li>
          </ul>
          <div className="pv-bar">
            <i style={{ width: '78%' }} />
          </div>
          <p className="pv-note">
            Nothing sits in a glovebox. Paperwork closes the same day the load does.
          </p>
        </>
      );

    /* ---- 5. Scheduling & Follow-ups ----------------------------------- */
    default:
      return (
        <>
          <div className="pv-head">
            <span className="pv-dot" />
            <b>Driver&apos;s day</b>
            <span className="pv-meta">Tuesday, 05 · all times local</span>
          </div>
          <ul className="pv-time">
            <li className="done">
              <span>06:00</span>
              <div>
                <b>Pickup appointment</b>
                <i>Dallas, TX · confirmed with shipper</i>
              </div>
            </li>
            <li className="done">
              <span>09:30</span>
              <div>
                <b>Check call</b>
                <i>On time, 210 mi in</i>
              </div>
            </li>
            <li className="now">
              <span>13:15</span>
              <div>
                <b>Fuel &amp; 30-min break</b>
                <i>Booked ahead on your fuel network</i>
              </div>
            </li>
            <li>
              <span>18:45</span>
              <div>
                <b>Delivery window opens</b>
                <i>Chicago, IL · receiver notified</i>
              </div>
            </li>
            <li>
              <span>19:30</span>
              <div>
                <b>Next load tendered</b>
                <i>Chicago → Nashville, ready to accept</i>
              </div>
            </li>
          </ul>
          <p className="pv-note">
            You drive. We keep everyone downstream informed before they ask.
          </p>
        </>
      );
  }
}
