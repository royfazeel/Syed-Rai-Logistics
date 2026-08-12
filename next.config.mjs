/** @type {import('next').NextConfig} */
const nextConfig = {
  /* The 3D engine, its vendored three.js and the page's stylesheet are served
     as static files out of public/ rather than being pulled through the
     bundler. That is deliberate: truck.js resolves `three` and `ez-tree`
     through an import map against a pinned, vendored copy, and it has been
     tuned and verified against exactly those builds on desktop and iOS.
     Re-resolving them through webpack could quietly change the scene, and the
     brief for this port was that nothing about the UI may change. */
  reactStrictMode: true,
};

export default nextConfig;
