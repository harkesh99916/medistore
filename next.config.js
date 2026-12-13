/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow any host for QR-code photo URLs pasted by stores (MVP).
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
};

module.exports = nextConfig;
