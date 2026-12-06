import { describe, expect, it } from "vitest";
import { readEnv } from "../../src/server/config/env";
import { testDatabaseUrl } from "../../scripts/test-database";
const valid = { DATABASE_URL: "postgresql://local:password@localhost/reps" };
describe("configuration", () => {
  it("reports an invalid DATABASE_URL by field name without revealing its value", () => {
    expect(() => readEnv({ DATABASE_URL: "sensitive-invalid-value" })).toThrow("DATABASE_URL");
    expect(() => readEnv({ DATABASE_URL: "sensitive-invalid-value" })).not.toThrow("sensitive-invalid-value");
  });
  it("requires DATABASE_URL", () => expect(() => readEnv({})).toThrow("DATABASE_URL"));
  it("accepts a valid DATABASE_URL", () => expect(readEnv(valid).DATABASE_URL).toBe(valid.DATABASE_URL));
  it("refuses destructive tests on remote or live databases", () => {
    for (const url of ["postgres://user@remote.example/reps_test", "postgres://user@localhost/reps"]) {
      expect(() => testDatabaseUrl({ TEST_DATABASE_URL: url, ALLOW_TEST_DATABASE_RESET: "true" })).toThrow();
    }
    expect(() => testDatabaseUrl({ TEST_DATABASE_URL: "postgres://user@localhost/reps_test" })).toThrow();
    expect(testDatabaseUrl({ TEST_DATABASE_URL: "postgres://user@postgres/reps_test", ALLOW_TEST_DATABASE_RESET: "true" })).toContain("reps_test");
  });
});
