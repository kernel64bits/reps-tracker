import { describe, expect, it } from "vitest";
import config from "../../next.config";

describe("security headers", () => {
  it("applies the response headers to every route", async () => {
    const rules = await config.headers!();
    const rule = rules.find((entry) => entry.source === "/(.*)");
    expect(rule).toBeDefined();
    const headers = Object.fromEntries(rule!.headers.map((header) => [header.key, header.value]));
    expect(headers).toEqual({
      "Content-Security-Policy": "frame-ancestors 'none'",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    });
  });

  it("keeps the existing Next.js settings", () => {
    expect(config.output).toBe("standalone");
    expect(config.poweredByHeader).toBe(false);
    expect(config.allowedDevOrigins).toEqual(["web", "web-e2e"]);
  });
});
