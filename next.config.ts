import type { NextConfig } from "next";

/**
 * The site is exported as plain static files (`out/`) so it can be hosted on
 * GitHub Pages, Firebase Hosting, Netlify, Vercel, etc.
 *
 * When you add server features later (Member Portal auth, a CMS webhook,
 * API routes), remove `output: "export"` and deploy to a Node host instead.
 */
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  // Don't let `next dev` write AGENTS.md into the repo (it blocked `git pull` on other machines)
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
