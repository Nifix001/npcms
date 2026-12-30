import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["pdfmake"],
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  async headers() {
  return [
    {
      source: "/verify/card",

      headers: [
        {
          key: "Cache-Control",

          value:
            "private, no-store, max-age=0",
        },

        {
          key: "Referrer-Policy",

          value: "no-referrer",
        },

        {
          key: "X-Content-Type-Options",

          value: "nosniff",
        },

        {
          key: "X-Frame-Options",

          value: "DENY",
        },

        {
          key: "X-Robots-Tag",

          value:
            "noindex, nofollow, noarchive",
        },

        {
          key: "Permissions-Policy",

          value:
            "camera=(), microphone=(), geolocation=()",
        },
      ],
    },
  ];
},
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
     root: path.resolve(process.cwd()),
  },
};

export default nextConfig;
