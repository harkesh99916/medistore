/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow any host for QR-code photo URLs pasted by stores (MVP).
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
  experimental: {
    serverActions: {
      // Forms upload files through Server Actions, whose default body limit is
      // 1 MB. Our own limits are 2 MB per photo (the store form can send two)
      // and 5 MB per stock import, so allow 6 MB to leave room for the
      // multipart overhead. Per-file limits are still enforced in actions.ts.
      bodySizeLimit: "6mb",
    },
  },
};

module.exports = nextConfig;
