import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const isPreview = process.env.VERCEL_ENV === "preview";
/** Origin only: a path in the env value would narrow the CSP source to that path. */
const supabaseOrigin = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL);

function originOf(url: string | undefined): string {
  try {
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
}

/**
 * Content-Security-Policy without nonces (Next docs, «Without Nonces»): nonces
 * would make every page dynamic, SRI is still experimental. So scripts and
 * styles allow 'unsafe-inline' (Next's inline bootstrap scripts, React style
 * attributes). What the policy does protect:
 *   • connect-src: data can only go to this app and Supabase, so injected code
 *     can't send it anywhere else;
 *   • no foreign scripts, images, fonts, frames, plugins (object-src), no
 *     <base> hijacking, forms only post to this app, no framing of the app.
 * Preview deployments also allow the Vercel toolbar (vercel.live).
 * HSTS is already set by Vercel for *.vercel.app.
 */
const csp = [
  ["default-src", "'self'"],
  ["script-src", "'self'", "'unsafe-inline'", isDev ? "'unsafe-eval'" : "", isPreview ? "https://vercel.live" : ""],
  ["style-src", "'self'", "'unsafe-inline'", isPreview ? "https://vercel.live" : ""],
  ["img-src", "'self'", "data:", "blob:", isPreview ? "https://vercel.live https://vercel.com" : ""],
  ["font-src", "'self'", isPreview ? "https://vercel.live https://assets.vercel.com" : ""],
  ["connect-src", "'self'", supabaseOrigin, isPreview ? "https://vercel.live wss://ws-us3.pusher.com" : ""],
  ["frame-src", isPreview ? "https://vercel.live" : "'none'"],
  ["manifest-src", "'self'"],
  ["worker-src", "'self'"],
  ["object-src", "'none'"],
  ["base-uri", "'self'"],
  ["form-action", "'self'"],
  ["frame-ancestors", "'none'"],
]
  .map((parts) => parts.filter(Boolean).join(" "))
  .join("; ");

/** Security headers for every route. */
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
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
