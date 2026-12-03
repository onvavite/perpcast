import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // GitHub Pages serves the project site under /perpcast/ — prefix all
  // asset/link URLs so JS/CSS load there (verified: absolute /_next/* 404s
  // under a subpath without this).
  basePath: "/perpcast",
};

export default nextConfig;
