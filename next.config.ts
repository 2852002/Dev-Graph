import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root explicitly: a stray lockfile in the user's home
  // directory (a parent of this repo) would otherwise make Next.js guess
  // the wrong project root.
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
