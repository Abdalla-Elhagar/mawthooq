import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // في الـ monorepo: يحدد جذر المشروع صراحةً عشان Next ما يلخبطش مع lockfiles تانية.
  turbopack: { root: path.join(__dirname, "../..") },
};

export default nextConfig;
