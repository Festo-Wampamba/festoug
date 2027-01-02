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
    formats: ["image/avif", "image/webp"],
    imageSizes: [32, 48, 64, 96, 128, 160, 256, 384, 512],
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
        source: "/images/variants/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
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
