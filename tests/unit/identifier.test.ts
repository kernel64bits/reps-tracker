import { describe, expect, it } from "vitest";
import { loginToEmail } from "../../src/features/auth/identifier";

describe("loginToEmail", () => {
  it("maps a plain login to a local address", () => expect(loginToEmail(" Ronan ")).toBe("ronan@reps.local"));
  it("keeps a real email", () => expect(loginToEmail("You@Example.com")).toBe("you@example.com"));
  it("encodes spaces and accents", () => expect(loginToEmail("Éric g")).toBe("+e9ric+20g@reps.local"));
});
