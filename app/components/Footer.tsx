import { BUILD_YEAR, NAV, SITE } from '@/lib/site';

export default function Footer() {
  return (
    <footer className="foot">
      <div className="shell">
        <div className="foot-top">
          <div>
            <a className="brand brand-lg" href="/">
              <img
                className="brand-logo"
                src="/assets/img/logo-180.png"
                alt="Rai Logistics"
                width={56}
                height={50}
                loading="lazy"
              />
              <span className="brand-name">
                Rai <b>Logistics</b>
              </span>
            </a>
            <p className="foot-legal">{SITE.legal}</p>
          </div>

          <div>
            <h4>Company</h4>
            <ul>
              {NAV.map(([label, href]) => (
                <li key={href}>
                  <a href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Contact</h4>
            <ul>
              <li>
                <a href={`tel:${SITE.phoneHref}`}>{SITE.phone}</a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </li>
              <li>
                <span>{SITE.address}</span>
              </li>
              <li>
                <span>{SITE.hours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="foot-bot">
          <span>
            © {BUILD_YEAR} {SITE.name}. {SITE.company}
          </span>
          <span>
            <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
