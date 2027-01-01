import type { NextConfig } from "next";

function mediaHostname(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_MEDIA_URL || "https://media.festoug.com").hostname;
  } catch {
    return "media.festoug.com";
  }
}

const nextConfig: NextConfig = {
  output: "standalone",
  // Parent folders may contain other projects and lockfiles. Resolve this app locally.
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: mediaHostname(),
      },
    ],
  },
  // The proxy adds a fresh script nonce on HTML responses.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "festoug.com" }],
        destination: "https://www.festoug.com/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
