/** @type {import('next').NextConfig} */

// Security headers for every page. Framing is limited to our own origin: the
// /templates gallery previews store designs in same-origin iframes, but no
// other site may embed the login, dashboard or admin pages (clickjacking).
const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
  // Don't advertise the framework in every response.
  poweredByHeader: false,
  // The app renders plain <img> tags and never uses next/image. Leaving the
  // optimizer on with a wildcard host turned /_next/image into an open proxy
  // that fetched and resized any https URL for anyone, so it is switched off.
  images: { unoptimized: true },
  experimental: {
    serverActions: {
      // Forms upload files through Server Actions, whose default body limit is
      // 1 MB. Our own limits are 2 MB per photo (the store form can send two)
      // and 5 MB per stock import, so allow 6 MB to leave room for the
      // multipart overhead. Per-file limits are still enforced in actions.ts.
      bodySizeLimit: "6mb",
    },
  },
  async headers() {
    return [
      // Pages only: the photo API routes set their own stricter CSP (sandbox),
      // which a second CSP header here would conflict with.
      { source: "/((?!api/).*)", headers: securityHeaders },
    ];
  },
};

module.exports = nextConfig;
