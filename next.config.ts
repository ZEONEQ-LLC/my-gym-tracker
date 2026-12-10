import type { NextConfig } from "next";

/**
 * Baseline security headers for every route. No Content-Security-Policy yet:
 * Next injects inline scripts, so a CSP needs nonces and its own PR.
 * HSTS is already set by Vercel for *.vercel.app.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
