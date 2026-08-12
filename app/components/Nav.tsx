import { NAV, SITE } from '@/lib/site';
import Icon from './Icon';

export default function Nav() {
  return (
    <header className="nav" id="nav">
      <div className="shell nav-in">
        <a className="brand" href="/">
          <img
            className="brand-logo"
            src="/assets/img/logo-180.png"
            alt="Rai Logistics"
            width={40}
            height={36}
          />
          <span className="brand-name">
            Rai <b>Logistics</b>
          </span>
        </a>

        <nav className="nav-links" id="navLinks">
          {NAV.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>

        <div className="nav-cta">
          <a className="btn btn-primary" href={`tel:${SITE.phoneHref}`}>
            <Icon name="call" />
            <span className="hide-sm">{SITE.phone}</span>
            <span className="only-sm">Call</span>
          </a>
          <button
            className="sndbtn"
            id="sndBtn"
            type="button"
            aria-pressed="false"
            aria-label="Turn ambience on"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 5 6 9H3v6h3l5 4z" />
              <path className="snd-wave" d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path className="snd-wave2" d="M18.5 6a9 9 0 0 1 0 12" />
              <path className="snd-off" d="M22 9l-6 6M16 9l6 6" />
            </svg>
          </button>
          <button className="burger" id="burger" aria-label="Menu" aria-expanded="false">
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
