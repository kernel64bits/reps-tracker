import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Keep `next dev` from rewriting AGENTS.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Explicit internal hostname used by the Compose browser-test runner.
  allowedDevOrigins: ["web", "web-e2e"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Anti-framing: no page may be embedded by another origin (clickjacking).
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default config;
