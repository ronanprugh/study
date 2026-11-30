import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served at ronanprugh.com/study via a rewrite in the personal-site repo
  // (see README). basePath prefixes every route, <Link>, redirect() and
  // /_next asset URL, so the zone doesn't collide with the portfolio's.
  basePath: "/study",
  experimental: {
    serverActions: {
      // Saving a set sends all its cards in one action, including any
      // embedded (data:) images, which are shrunk in the browser first.
      // Vercel caps function request bodies at 4.5 MB.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
