import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep our project instructions in AGENTS.md without the framework boilerplate.
  agentRules: false,
  devIndicators: false,
  // Next dev already accepts localhost. The local sign-in redirect also
  // needs scripts and the development WebSocket on the numeric address.
  allowedDevOrigins: ["127.0.0.1"],
  async redirects() {
    // Keep local pages, cookies and password recovery on one origin. Never
    // redirect API submissions or loosen their Origin/Host checks.
    if (process.env.NODE_ENV !== "development") return [];
    const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (!configured || !URL.canParse(configured)) return [];
    const url = new URL(configured);
    if (url.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(url.hostname)) return [];
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return [];
    const alias = url.hostname === "localhost" ? "127\\.0\\.0\\.1" : "localhost";
    const host = url.port ? alias + ":" + url.port : alias;
    return ["/", "/login", "/signup", "/forgot-password", "/reset-password", "/account"].map((source) => ({
      source,
      has: [{ type: "header" as const, key: "host", value: host }],
      destination: url.origin + source,
      permanent: false,
    }));
  },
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
