import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served at ronanprugh.com/study via a rewrite in the personal-site repo
  // (see README). basePath prefixes every route, <Link>, redirect() and
  // /_next asset URL, so the zone doesn't collide with the portfolio's.
  basePath: "/study",
};

export default nextConfig;
