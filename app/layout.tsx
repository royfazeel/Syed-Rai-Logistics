import type { Metadata, Viewport } from 'next';
import { ASSET_V, PAGE_DESC, PAGE_TITLE } from '@/lib/site';
import Nav from './components/Nav';
import Footer from './components/Footer';

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESC,
  icons: { icon: '/assets/img/favicon.png' },
  openGraph: { type: 'website', title: PAGE_TITLE, description: PAGE_DESC },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0e1a2e',
};

/* The 3D engine resolves `three`, `three/addons/` and `ez-tree` through this
   map against the vendored copies in public/. It has to be in the document
   before any module is fetched, which is why it is written by hand here rather
   than being left to the bundler. */
const IMPORT_MAP = JSON.stringify({
  imports: {
    three: '/assets/vendor/three/three.module.js',
    'three/addons/': '/assets/vendor/three/addons/',
    'ez-tree': '/assets/vendor/ez-tree/ez-tree.es.js',
  },
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
        <link rel="stylesheet" href={`/assets/css/site.css?v=${ASSET_V}`} />
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js');",
          }}
        />
        <script type="importmap" dangerouslySetInnerHTML={{ __html: IMPORT_MAP }} />
        {/* Deferred by definition — a module script does not run until the
            document has been parsed — so sitting in <head> is equivalent to
            sitting at the end of <body>, and it keeps the import map and the
            first module import next to each other where the order is obvious. */}
        <script type="module" src={`/assets/js/site.js?v=${ASSET_V}`} />
      </head>
      <body>
        {/* One canvas for the whole page: the hero act and the equipment rig are
            two scroll-driven acts on the same scene, so they share a renderer. */}
        <canvas id="truck-canvas" aria-hidden="true" />
        <div className="stage-veil" aria-hidden="true" />

        <Nav />

        <main className="page">{children}</main>

        <Footer />
      </body>
    </html>
  );
}
