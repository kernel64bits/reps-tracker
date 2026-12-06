import { describe, expect, it } from "vitest";
import { readAuthEnv } from "../../src/server/config/env";

describe("auth configuration", () => {
  it("requires a secret of at least 32 characters", () => {
    expect(() => readAuthEnv({ BETTER_AUTH_SECRET: "short" })).toThrow("BETTER_AUTH_SECRET");
  });
  it("splits trusted origins", () => {
    const env = readAuthEnv({ BETTER_AUTH_SECRET: "x".repeat(32), BETTER_AUTH_TRUSTED_ORIGINS: "http://a.test, http://b.test" });
    expect(env.BETTER_AUTH_TRUSTED_ORIGINS).toEqual(["http://a.test", "http://b.test"]);
  });
});
