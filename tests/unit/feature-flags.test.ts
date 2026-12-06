import { describe, expect, it } from "vitest";
import { readFeatureFlags } from "../../src/server/config/env";
describe("feature flags", () => {
  it("disables the design system when FEATURE_DESIGN_SYSTEM is unset", () => expect(readFeatureFlags({}).designSystem).toBe(false));
  it("disables the design system when FEATURE_DESIGN_SYSTEM is false", () => expect(readFeatureFlags({ FEATURE_DESIGN_SYSTEM: "false" }).designSystem).toBe(false));
  it("enables the design system only when FEATURE_DESIGN_SYSTEM is exactly true", () => expect(readFeatureFlags({ FEATURE_DESIGN_SYSTEM: "true" }).designSystem).toBe(true));
  it("treats other values such as 1 as disabled", () => expect(readFeatureFlags({ FEATURE_DESIGN_SYSTEM: "1" }).designSystem).toBe(false));
  it("does not require DATABASE_URL", () => expect(() => readFeatureFlags({ FEATURE_DESIGN_SYSTEM: "true" })).not.toThrow());
});
