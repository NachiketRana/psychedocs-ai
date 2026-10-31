import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @cursor/sdk ships .LICENSE.txt sidecars that Turbopack cannot bundle;
  // load it as a Node external in API routes instead.
  serverExternalPackages: ["@cursor/sdk"],
};

export default nextConfig;
