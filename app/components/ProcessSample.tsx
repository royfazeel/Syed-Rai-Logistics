import Icon from './Icon';

/**
 * A sample artefact for each step of the process, so "Quick setup call" shows
 * what actually gets collected rather than only asserting that it is quick.
 * Index order MUST match PROCESS in lib/site.ts.
 */
export default function ProcessSample({ i }: { i: number }) {
  switch (i) {
    case 0:
      return (
        <>
          <div className="ps-form">
            <div className="ps-row">
              <span>MC number</span>
              <b>MC&nbsp;1183742</b>
            </div>
            <div className="ps-row">
              <span>DOT number</span>
              <b>3910556</b>
            </div>
            <div className="ps-row">
              <span>Certificate of insurance</span>
              <b className="ok">
                <Icon name="check" />
                Received
              </b>
            </div>
            <div className="ps-row">
              <span>Home base</span>
              <b>Dallas, TX</b>
            </div>
            <div className="ps-row">
              <span>Preferred lanes</span>
              <b>TX ↔ IL · TX ↔ GA</b>
            </div>
            <div className="ps-row">
              <span>Floor rate</span>
              <b>$2.60/mi</b>
            </div>
          </div>
          <p className="ps-cap">One call, about 15 minutes. This is everything we need.</p>
        </>
      );

    case 1:
      return (
        <>
          <div className="ps-match">
            <div className="ps-match-top">
              <b>Dallas, TX → Chicago, IL</b>
              <span className="pv-chip on">Booked</span>
            </div>
            <div className="ps-bars">
              <div>
                <span>Broker&apos;s first offer</span>
                <i style={{ width: '75%' }} />
                <b>$2,400</b>
              </div>
              <div className="win">
                <span>What we booked</span>
                <i style={{ width: '100%' }} />
                <b>$3,180</b>
              </div>
            </div>
          </div>
          <p className="ps-cap">
            Same load, same day. The difference is the phone call you did not have to make.
          </p>
        </>
      );

    case 2:
      return (
        <>
          <div className="ps-doc">
            <div className="ps-doc-top">
              <b>Rate confirmation</b>
              <span>#RL-4471</span>
            </div>
            <div className="ps-doc-body">
              <div>
                <span>Carrier</span>
                <b>Your authority</b>
              </div>
              <div>
                <span>Lane</span>
                <b>Dallas, TX → Chicago, IL</b>
              </div>
              <div>
                <span>Agreed rate</span>
                <b>$3,180.00</b>
              </div>
              <div>
                <span>Detention</span>
                <b>$75/hr after 2 hrs</b>
              </div>
            </div>
            <div className="ps-sign">
              <i />
              <span>Signed &amp; returned 11:42</span>
            </div>
          </div>
          <p className="ps-cap">
            Read, checked for the terms that bite, and signed before you reach the on-ramp.
          </p>
        </>
      );

    default: {
      /* Inline pixel heights on purpose: percentage heights on grid items
         collapse, which is what flattened this chart the first time. */
      const weeks: [string, number, number][] = [
        ['1', 5900, 60],
        ['2', 6400, 68],
        ['3', 6250, 66],
        ['4', 7300, 80],
        ['5', 7900, 88],
        ['6', 8640, 100],
      ];
      return (
        <>
          <div
            className="ps-chart"
            role="img"
            aria-label="Weekly gross rising from $5,900 in week one to $8,640 in week six"
          >
            {weeks.map(([n, v, h], k) => (
              <div key={n} className={k === weeks.length - 1 ? 'is-now' : ''}>
                <b>${(v / 1000).toFixed(1)}k</b>
                <i style={{ height: `${Math.round(h * 1.1)}px` }} />
                <span>wk {n}</span>
              </div>
            ))}
          </div>
          <p className="ps-cap">
            Six weeks with the same truck. We keep pulling the weak lanes out of your week.
          </p>
        </>
      );
    }
  }
}
