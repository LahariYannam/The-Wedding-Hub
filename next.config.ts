import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep our project instructions in AGENTS.md without the framework boilerplate.
  agentRules: false,
  devIndicators: false,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
